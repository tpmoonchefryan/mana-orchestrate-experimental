#!/usr/bin/env node
import { constants as bufferConstants } from "node:buffer";
// SPDX-License-Identifier: Apache-2.0
// Adapted from Mana Orchestrate 5.11.1. Experimental channel and paired-version checks.
// The Skill fetch step puts one released
// engine on this device before any engine is there to ask:
//
//   node install.mjs --version <version> [--sha256 <digest>] [--home <device directory>]
//   node install.mjs --archive <local archive> [--sha256 <digest>] [--version <version>] [--home <device directory>]
//
// 1. The archive is the release einzbern-experimental-<version>.tar.gz, downloaded for --version, or the local
//    file --archive names, in which case nothing at all is fetched. Naming its .sig.json instead
//    requires an official signature. Every remote version requires it. This is the only
//    network use in the whole installation.
// 2. Its sha256 must equal --sha256, or else the digest its .sha256 states: downloaded beside the
//    archive, or read beside the local file. Otherwise the answer is INSTALL_ARCHIVE_DIGEST_MISMATCH
//    and not one file is written; nor for any other refusal before the unpack.
// 3. It is gunzipped and read as ustar here (the reader is inline: this file imports node: built-ins
//    only) into <device directory>/tmp-<random>/, all but manifest.json, which is set aside: the
//    install-tree digest it states is taken over the version directory without it.
// 4. The unpacked engine installs itself: scripts/einzbern.mjs engine-update --from <version
//    directory> --sha256 <the manifest's installTreeDigest> --version <version> checks the tree,
//    copies it to engine/<version>/, runs it once and makes it current
//    (packages/core/src/engine-home.ts). A refusal of the engine is passed on as it is.
// 5. The two stable launchers are placed as engine/einzbern.mjs and engine/hook.mjs, from the
//    version just installed.
// 6. The temporary directory is moved into <device directory>/trash/, never deleted, and the next
//    step, setup, is printed with EINZBERN_HOME pinned to this installation's device directory.
//
// The device directory is --home, else EINZBERN_HOME, else .einzbern in the user's home. Installing
// the version that is already current again changes nothing but the time engine/current names.
// The signed engine contains the model lock and installer. Model data is staged before
// engine-update. --archive is offline. --no-models skips all model and Python setup.
// Prints {"ok":true,"reasonCode":"INSTALL_ENGINE_READY",...} on stdout, or a reason code and its
// details on stderr with exit code 1.

import * as stableInstaller from "./stable.mjs";
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { copyFile, lstat, mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const RELEASE_REPOSITORY = "tpmoonchefryan/einzbern-experimental";
const ENGINE_NAME = "einzbern-experimental";
export const CHANNEL_VERSION = "6.0.0-experimental.3";
export const MODEL_VERSION = "1.0.0";
const DEVICE_DIRECTORY = ".einzbern";
const ENGINE_DIRECTORY = "engine";
const TRASH_DIRECTORY = "trash";
const MANIFEST_FILE = "manifest.json";
const MANIFEST_SCHEMA_VERSION = "einzbern.release-manifest.v1";
const ENGINE_ENTRY = Object.freeze(["scripts", "einzbern.mjs"]);
// Each launcher of the release and the name it has in engine/.
const LAUNCHERS = Object.freeze([
  { from: ["launchers", "einzbern.mjs"], to: "einzbern.mjs" },
  { from: ["launchers", "hook.mjs"], to: "hook.mjs" },
]);
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;
const DIGEST_PATTERN = /^[0-9a-f]{64}$/u;
const FLAGS = Object.freeze(["--version", "--archive", "--sha256", "--home", "--no-models", "--model-archive", "--wheelhouse"]);
const USAGE = "usage: node install.mjs --version <version> | --archive <local archive> [--sha256 <digest>] [--version <version>] [--home <device directory>] [--switch-from <current-version>] [--no-models | --model-archive <tar.zst> [--wheelhouse <dir>]]";
const BLOCK = 512;

class InstallError extends Error {
  constructor(reasonCode, message, details = {}) {
    super(message);
    this.name = "InstallError";
    this.reasonCode = reasonCode;
    this.details = details;
  }
}

function fail(reasonCode, message, details = {}) {
  throw new InstallError(reasonCode, message, details);
}

// The standalone bootstrap embeds the independently pinned verifier below.
// Offline verification never loads trust material supplied by an archive.
export const OFFICIAL_RECEIPT_BYTES = 2 * 1024 * 1024;
const repositoryIds = Object.freeze({ "einzbern-experimental": "1512085825", "mana-orchestrate-experimental": "1512085879" });
const ownerId = "253097889";
const githubSource = "https://github.com/" + RELEASE_REPOSITORY;
const branch = "refs/heads/main";
const workflow = ".github/workflows/official-signing.yml";
const signerUri = githubSource + "/" + workflow + "@" + branch;
const issuer = "https://token.actions.githubusercontent.com";
const fields = ["schemaVersion", "version", "repositoryId", "helperRepositoryId", "commit", "helperCommit",
  "tag", "tagOid", "helperTagOid", "lockSha256", "manifestSha256", "engineSha256", "skillSha256",
  "installTreeDigest", "dependenciesSha256", "modelSha256", "modelManifestSha256",
  "modelCardSha256", "modelLicensesSha256"];

function invalidReceipt() {
  fail("OFFICIAL_SIGNATURE_INVALID", "The signed release record does not match this artifact");
}

function requireProof(condition) {
  if (!condition) invalidReceipt();
}

function readStatement(s) {
  requireProof(s && Object.keys(s).length === fields.length &&
    fields.every(key => Object.hasOwn(s, key) && typeof s[key] === "string") &&
    s.schemaVersion === "einzbern.experimental-release.v3" && s.repositoryId === repositoryIds[ENGINE_NAME] &&
    s.helperRepositoryId === repositoryIds["mana-orchestrate-experimental"] && s.tag === "v" + s.version &&
    s.version === CHANNEL_VERSION &&
    requiresOfficialSignature(s.version) &&
    [s.commit, s.helperCommit, s.tagOid, s.helperTagOid].every(value => /^[a-f0-9]{40}$/u.test(value)) &&
    fields.slice(9).every(key => DIGEST_PATTERN.test(s[key])));
  return Object.fromEntries(fields.map(key => [key, s[key]]));
}

function sha256Bytes(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function checkAssets(subjects, expected) {
  requireProof(Array.isArray(subjects) && subjects.length === Object.keys(expected).length);
  const names = new Set();
  for (const subject of subjects) {
    const name = subject.name;
    requireProof(typeof name === "string" && !names.has(name) && Object.hasOwn(expected, name) &&
      DIGEST_PATTERN.test(expected[name]) && subject.digest?.sha256 === expected[name]);
    names.add(name);
  }
}

// Fulcio's GitHub extensions 1.3.6.1.4.1.57264.1.8 onwards are DER UTF8Strings.
// Bind certificate claims independently of the signed provenance predicate.
function checkClaims(identity, claims) {
  for (const [suffix, value] of Object.entries(claims)) {
    const entries = identity.oids.filter(item => item.oid.id.join(".") === "1.3.6.1.4.1.57264.1." + suffix);
    const bytes = Buffer.from(value, "utf8");
    requireProof(entries.length === 1 && bytes.length < 128 &&
      Buffer.from(entries[0].value).equals(Buffer.concat([Buffer.from([12, bytes.length]), bytes])));
  }
}

function checkProvenance(proof, s) {
  const { identity, statement: att } = proof;
  requireProof(identity.subjectAlternativeName === signerUri && identity.extensions?.issuer === issuer &&
    att._type === "https://in-toto.io/Statement/v1" && att.predicateType === "https://slsa.dev/provenance/v1");
  const { buildDefinition: build, runDetails } = att.predicate;
  const source = build.externalParameters.workflow;
  const github = build.internalParameters.github;
  const invocation = runDetails.metadata.invocationId;
  requireProof(build.buildType === "https://actions.github.io/buildtypes/workflow/v1" &&
    source.repository === githubSource && source.path === workflow && source.ref === branch &&
    github.repository_id === s.repositoryId && github.repository_owner_id === ownerId &&
    github.event_name === "workflow_dispatch" && github.runner_environment === "github-hosted" &&
    runDetails.builder.id === signerUri &&
    typeof invocation === "string" && invocation.startsWith(githubSource + "/actions/runs/") &&
    /^\d+\/attempts\/\d+$/u.test(invocation.slice((githubSource + "/actions/runs/").length)));
  const matches = build.resolvedDependencies.filter(d => d.uri === "git+" + githubSource + "@" + branch);
  requireProof(matches.length === 1 && matches[0].digest.gitCommit === s.commit);
  checkClaims(identity, {
    8: issuer, 9: signerUri, 10: s.commit, 11: "github-hosted", 12: githubSource, 13: s.commit,
    14: branch, 15: s.repositoryId, 16: githubSource.slice(0, githubSource.lastIndexOf("/")),
    17: ownerId, 18: signerUri, 19: s.commit, 20: "workflow_dispatch", 21: invocation, 22: "public",
  });
  checkAssets(att.subject, {
    "release-inputs.json": sha256Bytes(JSON.stringify(s)),
    [ENGINE_NAME + "-" + s.version + ".tar.gz"]: s.engineSha256,
    ["mana-orchestrate-experimental-" + s.version + ".json"]: s.skillSha256,
    "dependency-materialization.json": s.manifestSha256,
    "dependencies.tar.gz": s.dependenciesSha256,
    ["emx-models-v" + MODEL_VERSION + ".manifest.json"]: s.modelManifestSha256,
    "MODEL-CARD.md": s.modelCardSha256,
    "MODEL-LICENSES.txt": s.modelLicensesSha256,
  });
}

export function verifyOfficial(bytes, kind, digest, version = null) {
  try {
    requireProof(Buffer.isBuffer(bytes) && bytes.length <= OFFICIAL_RECEIPT_BYTES &&
      ["engine", "skill", "manifest", "dependencies", "model", "modelManifest"].includes(kind));
    const record = JSON.parse(bytes.toString("utf8"));
    requireProof(Object.keys(record).length === 2 && record.bundle && record.statement);
    const s = readStatement(record.statement);
    requireProof((version === null || version === s.version) && s[kind + "Sha256"] === digest);
    checkProvenance(verifySigstoreBundle(record.bundle, "actions"), s);
    return s;
  } catch {
    invalidReceipt();
  }
}

// Release proofs are created only when GitHub locks a release. They cannot be
// embedded in the draft. After publication compare every asset and the tag object.
export function verifyImmutableRelease(bundle, name, statement, assets) {
  try {
    requireProof(Object.hasOwn(repositoryIds, name) && Object.keys(assets).length > 0);
    const { identity, statement: att } = verifySigstoreBundle(bundle, "release");
    const p = att.predicate;
    const repo = RELEASE_REPOSITORY.split("/")[0] + "/" + name;
    const purl = "pkg:github/" + repo + "@" + statement.tag;
    requireProof(identity.subjectAlternativeName === "https://dotcom.releases.github.com" &&
      !identity.extensions?.issuer && att._type === "https://in-toto.io/Statement/v1" &&
      att.predicateType === "https://in-toto.io/attestation/release/v0.2" &&
      p.repository === repo && p.ownerId === ownerId && p.repositoryId === repositoryIds[name] &&
      p.packageId === repositoryIds[name] && p.tag === "v" + statement.version && p.purl === purl);
    const tag = att.subject.filter(item => item.uri === purl);
    const oid = name === ENGINE_NAME ? statement.tagOid : statement.helperTagOid;
    requireProof(tag.length === 1 && /^[a-f0-9]{40}$/u.test(oid) && tag[0].digest.sha1 === oid);
    checkAssets(att.subject.filter(item => item !== tag[0]), assets);
    return true;
  } catch {
    invalidReceipt();
  }
}


import { verifySigstoreBundle } from "./sigstore.mjs";


// Remote stable releases after the last pre-signing release must carry a signature.
// Local community builds use an explicit .community.tar.gz name. Never fall back after a failed verification.
export function requiresOfficialSignature() { return true; }

async function localReceipt(archive, required) {
  try {
    const path = archive + ".sig.json";
    const stats = await lstat(path);
    if (!stats.isFile() || stats.size > OFFICIAL_RECEIPT_BYTES) invalidReceipt();
    return await readFile(path);
  } catch (error) {
    if (!required && error.code === "ENOENT") return null;
    invalidReceipt();
  }
}

export function parseArguments(argv) {
  const values = new Map();
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    const value = flag === "--no-models" ? "true" : argv[++index];
    if (!FLAGS.includes(flag) || value === undefined || value.length === 0 || value.startsWith("--") || values.has(flag)) fail("INSTALL_USAGE", USAGE);
    values.set(flag, value);
  }
  const version = values.get("--version") ?? null;
  const archive = values.has("--archive") ? resolve(values.get("--archive")) : null;
  const sha256 = values.get("--sha256") ?? null;
  if (version === null && archive === null) fail("INSTALL_USAGE", `${USAGE}: name a --version to download or a local --archive`);
  if (version !== null && !VERSION_PATTERN.test(version)) fail("INSTALL_VERSION_INVALID", `${version} is not an engine version`, { actual: version });
  if (sha256 !== null && !DIGEST_PATTERN.test(sha256)) fail("INSTALL_SHA256_INVALID", "--sha256 must be 64 lowercase hexadecimal characters", { actual: sha256 });
  if (version !== null && version !== CHANNEL_VERSION) fail("INSTALL_VERSION_MISMATCH", "Use the matching Experimental Skill");
  if (archive?.endsWith(".community.tar.gz") && !sha256) fail("INSTALL_SHA256_MISSING", "A local build requires an independently verified --sha256");
  const configured = process.env.EINZBERN_HOME;
  if (!values.has("--home") && typeof configured === "string" && configured.length > 0 && !isAbsolute(configured)) {
    fail("DEVICE_HOME_INVALID", "EINZBERN_HOME must be an absolute path");
  }
  const home = values.has("--home") ? resolve(values.get("--home"))
    : typeof configured === "string" && configured.length > 0 ? resolve(configured) : join(homedir(), DEVICE_DIRECTORY);
  const signed = archive?.endsWith(".sig.json") === true;
  const modelArchive = values.has("--model-archive") ? resolve(values.get("--model-archive")) : null;
  const wheels = values.has("--wheelhouse") ? resolve(values.get("--wheelhouse")) : null;
  if ((values.has("--no-models") && (modelArchive || wheels)) || (wheels && !modelArchive)) fail("INSTALL_USAGE", USAGE);
  // A source-only community rehearsal is offline and never grants network permission.
  const noModels = values.has("--no-models") || Boolean(archive?.endsWith(".community.tar.gz") && !modelArchive);
  return { version, archive: signed ? archive.slice(0, -9) : archive, sha256, home, signed, noModels, modelArchive, wheels };
}

function nextSetupCommand(home) {
  const launcher = join(home, ENGINE_DIRECTORY, "einzbern.mjs");
  const setup = `setup --mode fresh --project "<dir>" --at "<UTC>"`;
  if (process.platform === "win32") {
    const quotePowerShell = value => `'${value.replaceAll("'", "''")}'`;
    return `$env:EINZBERN_HOME = ${quotePowerShell(home)}; node ${quotePowerShell(launcher)} ${setup}`;
  }
  const quotePosix = value => `'${value.replaceAll("'", "'\"'\"'")}'`;
  return `EINZBERN_HOME=${quotePosix(home)} node ${quotePosix(launcher)} ${setup}`;
}

function releaseUrl(version, file) {
  return `https://github.com/${RELEASE_REPOSITORY}/releases/download/v${version}/${file}`;
}

async function download(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    fail("INSTALL_DOWNLOAD_FAILED", `${url} could not be fetched: ${String(error?.message ?? error)}`, { url });
  }
  if (!response.ok) fail("INSTALL_DOWNLOAD_FAILED", `${url} answered ${response.status}`, { url, status: String(response.status) });
  return Buffer.from(await response.arrayBuffer());
}

// The first word of a .sha256 file, as sha256sum writes it: "<digest>  <file name>".
function statedDigest(text, source) {
  const digest = String(text).trim().split(/\s+/u)[0] ?? "";
  if (!DIGEST_PATTERN.test(digest)) fail("INSTALL_SHA256_INVALID", `${source} does not state a sha256`, { file: source });
  return digest;
}

/** The archive's bytes and the digest they must have: nothing is written, and a local archive fetches nothing. */
async function obtainArchive({ version, archive, sha256 }) {
  if (archive !== null) {
    let bytes;
    try {
      bytes = await readFile(archive);
    } catch (error) {
      fail("INSTALL_ARCHIVE_UNREADABLE", `${archive} cannot be read (${error?.code ?? "error"})`, { file: archive });
    }
    if (sha256 !== null) return { bytes, expected: sha256, source: archive };
    let stated;
    try {
      stated = await readFile(`${archive}.sha256`, "utf8");
    } catch {
      fail("INSTALL_SHA256_MISSING", `no --sha256 was given and ${archive}.sha256 cannot be read`, { file: `${archive}.sha256` });
    }
    return { bytes, expected: statedDigest(stated, `${archive}.sha256`), source: archive };
  }
  const url = releaseUrl(version, `${ENGINE_NAME}-${version}.tar.gz`);
  const bytes = await download(url);
  const expected = sha256 ?? statedDigest((await download(`${url}.sha256`)).toString("utf8"), `${url}.sha256`);
  const receipt = requiresOfficialSignature(version) ? await download(url + ".sig.json") : null;
  return { bytes, expected, source: url, receipt };
}

function text(block, offset, length) {
  const field = block.subarray(offset, offset + length);
  const end = field.indexOf(0);
  return field.subarray(0, end === -1 ? length : end).toString("utf8");
}

function octal(block, offset, length) {
  const value = text(block, offset, length).trim();
  if (!/^[0-7]+$/u.test(value)) fail("INSTALL_ARCHIVE_INVALID", "a tar header holds a field that is not an octal number");
  return Number.parseInt(value, 8);
}

function safePath(path) {
  if (path.length === 0 || path.startsWith("/") || /^[A-Za-z]:/u.test(path) || path.includes("\\") || path.includes("\0") ||
    path.split("/").some((part) => part === "" || part === "." || part === "..")) {
    fail("INSTALL_ARCHIVE_INVALID", `the archive holds ${JSON.stringify(path)}, a path that leaves the directory it is unpacked into`, { path });
  }
  if (process.platform === "win32" && path.split("/").some(part =>
    /[<>:"|?*\u0000-\u001f]/u.test(part) || /[. ]$/u.test(part) || /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(part))) {
    fail("INSTALL_ARCHIVE_INVALID", `the archive holds a Windows-unsafe path ${JSON.stringify(path)}`, { path });
  }
  return path;
}

// The regular files of a ustar archive, {path, mode, bytes}. Links, devices and extension headers
// are refused, as are absolute or climbing paths, duplicates, bad checksums and a cut archive;
// directory entries are read past.
function readUstar(archive) {
  if (archive.length % BLOCK !== 0) fail("INSTALL_ARCHIVE_INVALID", "the archive is not a whole number of tar blocks");
  const files = [];
  const seen = new Set();
  for (let offset = 0; ;) {
    if (offset + BLOCK > archive.length) fail("INSTALL_ARCHIVE_INVALID", "the archive ends before its end-of-archive blocks");
    const header = archive.subarray(offset, offset + BLOCK);
    if (header.every((byte) => byte === 0)) {
      if (archive.length - offset < 2 * BLOCK || !archive.subarray(offset).every((byte) => byte === 0)) fail("INSTALL_ARCHIVE_INVALID", "the archive does not end in two zero blocks");
      return files;
    }
    let sum = 0;
    for (let index = 0; index < BLOCK; index += 1) sum += index >= 148 && index < 156 ? 0x20 : header[index];
    if (octal(header, 148, 8) !== sum) fail("INSTALL_ARCHIVE_INVALID", "a tar header's checksum does not match its bytes");
    if (text(header, 257, 6) !== "ustar" || header[262] !== 0) fail("INSTALL_ARCHIVE_INVALID", "a header is not a ustar header");
    const prefix = text(header, 345, 155);
    const name = prefix === "" ? text(header, 0, 100) : `${prefix}/${text(header, 0, 100)}`;
    const type = String.fromCharCode(header[156]);
    const size = octal(header, 124, 12);
    const start = offset + BLOCK;
    if (start + size > archive.length) fail("INSTALL_ARCHIVE_INVALID", `${name} is cut short`, { path: name });
    offset = start + Math.ceil(size / BLOCK) * BLOCK;
    if (type === "5") {
      safePath(name.endsWith("/") ? name.slice(0, -1) : name);
      continue;
    }
    if (type !== "0" && type !== "\0") fail("INSTALL_ARCHIVE_INVALID", `${name} is a tar entry of type ${JSON.stringify(type)}; only files are unpacked`, { path: name });
    const path = safePath(name);
    const identity = process.platform === "win32" ? path.toLowerCase() : path;
    if (seen.has(identity)) fail("INSTALL_ARCHIVE_INVALID", `${path} is in the archive twice`, { path });
    seen.add(identity);
    files.push({ path, mode: octal(header, 100, 8) & 0o777, bytes: archive.subarray(start, start + size) });
  }
}

/** The files of the release under its one version directory, and its manifest. */
function readRelease(bytes, requested) {
  let tar;
  try {
    tar = gunzipSync(bytes);
  } catch {
    fail("INSTALL_ARCHIVE_INVALID", "the archive is not gzip data");
  }
  const files = readUstar(tar);
  const top = files[0]?.path.split("/")[0] ?? "";
  const version = top.startsWith(`${ENGINE_NAME}-`) ? top.slice(ENGINE_NAME.length + 1) : "";
  if (!VERSION_PATTERN.test(version) || !files.every((file) => file.path.startsWith(`${top}/`))) {
    fail("INSTALL_ARCHIVE_INVALID", `the archive is not one ${ENGINE_NAME}-<version>/ directory`);
  }
  if (requested !== null && requested !== version) {
    fail("INSTALL_VERSION_MISMATCH", `the archive holds ${ENGINE_NAME} ${version}, not ${requested}`, { required: requested, actual: version });
  }
  const find = (...parts) => files.find((file) => file.path === [top, ...parts].join("/"));
  for (const parts of [ENGINE_ENTRY, ...LAUNCHERS.map((launcher) => launcher.from)]) {
    if (find(...parts) === undefined) fail("INSTALL_ARCHIVE_INVALID", `the archive holds no ${parts.join("/")}`, { path: parts.join("/") });
  }
  let manifest = null;
  try {
    manifest = JSON.parse(find(MANIFEST_FILE)?.bytes.toString("utf8") ?? "null");
  } catch {
    manifest = null;
  }
  if (manifest?.schemaVersion !== MANIFEST_SCHEMA_VERSION || manifest.version !== version || !DIGEST_PATTERN.test(String(manifest.installTreeDigest))) {
    fail("INSTALL_ARCHIVE_INVALID", `the archive's ${MANIFEST_FILE} is not an ${MANIFEST_SCHEMA_VERSION} manifest for ${version}`, { path: MANIFEST_FILE });
  }
  return { top, version, manifest, files };
}

async function unpack(release, temporary) {
  for (const file of release.files) {
    const inside = file.path.slice(release.top.length + 1);
    const target = inside === MANIFEST_FILE ? join(temporary, MANIFEST_FILE) : join(temporary, ...file.path.split("/"));
    const offset = relative(temporary, target);
    if (offset === "" || offset.startsWith("..") || isAbsolute(offset)) fail("INSTALL_ARCHIVE_INVALID", `${file.path} would be written outside ${temporary}`, { path: file.path });
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.bytes, { mode: file.mode });
  }
  return join(temporary, release.top);
}

function lastJsonLine(output) {
  try {
    return JSON.parse(String(output).trim().split("\n").at(-1) ?? "");
  } catch {
    return null;
  }
}

function engineUpdate(tree, release, home, at) {
  const run = spawnSync(process.execPath, [join(tree, ...ENGINE_ENTRY), "engine-update", "--from", tree, "--sha256", release.manifest.installTreeDigest, "--version", release.version, "--at", at], {
    cwd: dirname(tree),
    encoding: "utf8",
    env: { ...process.env, EINZBERN_HOME: home },
    maxBuffer: bufferConstants.MAX_LENGTH,
    windowsHide: true,
  });
  const answer = lastJsonLine(run.status === 0 ? run.stdout : run.stderr);
  if (run.status === 0 && answer?.reasonCode === "ENGINE_UPDATED") return answer;
  if (answer !== null && typeof answer.reasonCode === "string") {
    const { ok: _ok, reasonCode, error, ...details } = answer;
    throw new InstallError(reasonCode, String(error ?? reasonCode), details);
  }
  fail("INSTALL_ENGINE_UPDATE_FAILED", `engine-update did not answer: ${String(run.error?.message ?? run.stderr ?? "").trim().split("\n").at(-1)}`);
}

async function launcherMatches(source, target) {
  try {
    if (!(await lstat(target)).isFile()) return false;
    return (await readFile(target)).equals(await readFile(source));
  } catch { return false; }
}

async function placeLaunchers(home, current) {
  const engine = join(home, ENGINE_DIRECTORY);
  const placed = {};
  for (const launcher of LAUNCHERS) {
    const source = join(engine, current.version, ...launcher.from);
    const target = join(engine, launcher.to);
    if (!(await launcherMatches(source, target))) {
      const partial = join(engine, `.${launcher.to}.${randomBytes(6).toString("hex")}.partial`);
      try {
        await copyFile(source, partial);
        await rename(partial, target);
      } catch (error) {
        const cleanupError = await rm(partial, { force: true }).then(() => null, error => String(error?.message ?? error));
        fail("INSTALL_LAUNCHER_UPDATE_FAILED",
          `Engine ${current.version} is already current, but ${launcher.to} was not updated. Resolve the file error and retry the same installation: ${String(error?.message ?? error)}`,
          { current, launcher: target, code: error?.code, ...(cleanupError === null ? {} : { partial, cleanupError }) });
      }
    }
    placed[launcher.to] = target;
  }
  return placed;
}

async function install(options) {
  const { bytes, expected, source, receipt } = await obtainArchive(options);
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expected) {
    fail("INSTALL_ARCHIVE_DIGEST_MISMATCH", `${basename(source)} does not have the sha256 it was published with`, { required: expected, actual });
  }
  const signature = options.archive === null ? receipt : await localReceipt(options.archive, options.signed);
  const attestation = signature ? verifyOfficial(signature, "engine", actual, options.version) : null;
  const release = readRelease(bytes, CHANNEL_VERSION);
  if (attestation) {
    if (release.version !== attestation.version || release.manifest.installTreeDigest !== attestation.installTreeDigest) invalidReceipt();
  } else if (requiresOfficialSignature(release.version) && !options.archive?.endsWith(".community.tar.gz")) {
    invalidReceipt();
  }
  // Recompute the tree before staging or executing a single file, including for local builds.
  const entries = release.files.filter(file => file.path !== release.top + "/" + MANIFEST_FILE).map(file => {
    let bytes = file.bytes;
    if (!bytes.includes(0)) {
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        bytes = Buffer.from(bytes.toString("utf8").replaceAll("\r\n", "\n"));
      } catch { /* Binary content retains its original digest. */ }
    }
    return { path: file.path.slice(release.top.length + 1), sha256: sha256Bytes(bytes), size: bytes.length };
  }).sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  const actualTree = sha256Bytes(JSON.stringify({ entries, schemaVersion: "einzbern.install-tree-digest.v1" }) + "\n");
  if (actualTree !== release.manifest.installTreeDigest) fail("INSTALL_TREE_DIGEST_MISMATCH", "Archive contents differ from the declared install tree");
  const at = new Date().toISOString().replace(/\.\d{3}Z$/u, "Z");
  const temporary = join(options.home, `tmp-${randomBytes(8).toString("hex")}`);
  await mkdir(temporary, { recursive: true });
  let report;
  let primary;
  try {
    const tree = await unpack(release, temporary);
    // Check the archive's own generated Skill against its own engine before switching current.
    // Legacy releases remain installable as legacy; they do not gain new native guarantees.
    const skill = release.files.find(file => file.path === `${release.top}/skill/mana-orchestrate/SKILL.md`)?.bytes.toString("utf8") ?? "";
    if (skill.includes("Execution protocol: tcrn.host-execution-request.v1.")) {
      const probe = spawnSync(process.execPath, [join(tree, ...ENGINE_ENTRY), "commands"], { encoding: "utf8", timeout: 30_000, maxBuffer: 4 * 1024 * 1024 });
      let commands = [];
      try { const result = JSON.parse(probe.stdout); commands = Array.isArray(result.commands) ? result.commands : []; } catch { /* mismatch is reported below */ }
      const required = [
        "execution-host-prepare",
        "execution-host-record",
        "execution-host-evidence",
        ...(skill.includes("`execution-codex-peer-record`") ? ["execution-codex-peer-record", "execution-codex-peer-evidence"] : []),
        ...(skill.includes("`execution-antigravity-swarm-record`") ? ["execution-antigravity-swarm-record", "execution-antigravity-swarm-evidence"] : []),
      ];
      const missing = required.filter(name => !commands.some(command => command.name === name));
      if (probe.status !== 0 || missing.length) fail("INSTALL_SKILL_ENGINE_MISMATCH", "The archive's generated Skill and engine commands do not match", { missing });
    }
    const meta = JSON.parse(await readFile(join(tree, "emx", "release.json"), "utf8"));
    if (meta.version !== CHANNEL_VERSION || meta.channel !== ENGINE_NAME) fail("INSTALL_VERSION_MISMATCH", "Unexpected release channel");
    const paired = await readFile(join(tree, "skill", "mana-orchestrate", "SKILL.md"));
    if (!paired.equals(await readFile(new URL("../SKILL.md", import.meta.url)))) fail("INSTALL_SKILL_ENGINE_MISMATCH", "Experimental Skill differs from the one in the engine");
    let models = { source: "skipped" };
    if (!options.noModels) {
      try {
        const runtime = join(tree, "emx", "runtime");
        const manifest = JSON.parse(await readFile(join(runtime, "models.json"), "utf8"));
        if (manifest.version !== MODEL_VERSION) invalidReceipt();
        const { installModels } = await import(pathToFileURL(join(runtime, "install-models.mjs")).href);
        const archive = options.modelArchive || (options.archive && join(dirname(options.archive), manifest.file));
        models = await installModels({ home: options.home, archive, wheels: options.wheels,
          signed: attestation, offline: Boolean(options.archive || options.modelArchive) });
      } catch (error) {
        fail("MODEL_INSTALL_FAILED", "Current engine unchanged. Retry with verified files or --no-models for rules only.",
          { cause: String(error?.message ?? error).slice(0, 256) });
      }
    }
    await options.assertCurrent();
    const updated = engineUpdate(tree, release, options.home, at);
    report = { models, version: release.version, installed: updated.installed, current: updated.current, launchers: await placeLaunchers(options.home, updated.current) };
  } catch (error) {
    primary = error;
  }
  try {
    const trash = join(options.home, TRASH_DIRECTORY);
    await mkdir(trash, { recursive: true });
    await rename(temporary, join(trash, `install-${at.replaceAll(":", "")}-${basename(temporary)}`));
  } catch (cleanupError) {
    const cleanupMessage = String(cleanupError?.message ?? cleanupError);
    throw new InstallError(primary?.reasonCode ?? "INSTALL_INTERNAL_ERROR",
      `${String(primary?.message ?? "installation completed but staging preservation failed")}; staging preservation failed: ${cleanupMessage}; retained staging: ${temporary}`,
      { ...(primary?.details ?? {}), temporary, cleanupError: cleanupMessage });
  }
  if (primary !== undefined) throw primary;
  return {
    ...report,
    archiveSha256: actual,
    officialSignatureVerified: attestation !== null,
    installTreeDigest: release.manifest.installTreeDigest,
    next: nextSetupCommand(options.home),
  };
}

// Parse the channel independently of the directory this Skill came from.
// Only the two pinned protocols can be selected. Never infer a channel from
// untrusted archive contents or retry a failed signature against another issuer.
export function selection(args) {
  const argv = [...args];
  const at = argv.indexOf("--switch-from");
  const from = at < 0 ? null : argv.splice(at, 2)[1];
  if (from !== null && !VERSION_PATTERN.test(from ?? "")) fail("INSTALL_USAGE", USAGE);
  const pos = argv.indexOf("--version");
  const version = pos === -1 ? null : argv[pos+1];
  const stable = version === "5.11.1";
  const options = (stable ? stableInstaller.parseArguments : parseArguments)(argv);
  if (stable && options.archive?.endsWith(".community.tar.gz") && !options.sha256)
    fail("INSTALL_SHA256_MISSING", "A local build requires an independently verified --sha256");
  return { options, from, channel: stable ? "stable" : "experimental" };
}

async function exists(path) {
  try { return await lstat(path); }
  catch (e) { if (e.code === "ENOENT") return null; throw e; }
}

async function checkDevice(home, channel, from) {
  const root = join(homedir(), DEVICE_DIRECTORY);
  const canonical = async dir => await exists(dir) ? realpath(dir) : dir;
  if (await canonical(home) === await canonical(root)) {
    for (const name of ["active.json", "memory.sock"]) {
      if (await exists(join(homedir(), ".local/share/emx", name)))
        fail("EXPERIMENTAL_SERVICE_ACTIVE", "Detach the current resident service before installing either channel");
    }
  }
  const file = join(home, "engine/current");
  const stat = await exists(file);
  if (!stat) {
    if (from !== null) fail("INSTALL_CURRENT_CHANGED", "No current version");
    return null;
  }
  if (!stat.isFile()) fail("INSTALL_DEVICE_INVALID", "Invalid engine pointer");
  const input = await readFile(file, "utf8");
  const pointer = JSON.parse(input);
  const current = pointer.version;
  if (pointer.schemaVersion !== "einzbern.engine-current.v1" || !VERSION_PATTERN.test(current))
    fail("INSTALL_DEVICE_INVALID", "Invalid engine pointer");
  const active = /^\d+\.\d+\.\d+$/u.test(current) ? "stable" :
    /^\d+\.\d+\.\d+-experimental\.\d+$/u.test(current) ? "experimental" : null;
  if (!active) fail("INSTALL_DEVICE_INVALID", "Unrecognized current channel");
  if (from !== null && from !== current) fail("INSTALL_CURRENT_CHANGED", "The active version changed");
  if (active !== channel && from !== current)
    fail("INSTALL_CHANNEL_CHANGE_REQUIRED", "Review the backup and authorize a channel switch using --switch-from " + current);
  return input;
}

async function installSelected(args) {
  const { channel, options, from } = selection(args);
  const check = () => checkDevice(options.home, channel, from);
  const before = await check();
  const assertCurrent = async () => {
    if (before !== await check()) fail("INSTALL_CURRENT_CHANGED", "The active engine changed during installation");
  };
  await mkdir(options.home, { recursive:true, mode:0o700 });
  const lock = join(options.home, ".mana-install.sqlite");
  const stat = await exists(lock);
  if (stat && (!stat.isFile() || stat.nlink !== 1)) fail("INSTALL_DEVICE_INVALID", "Invalid installer lock");
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(lock);
  try {
    try { db.exec("BEGIN IMMEDIATE"); }
    catch { fail("INSTALL_BUSY", "Another Mana installation is in progress"); }
    await assertCurrent();
    const run = channel === "stable" ? stableInstaller.install : install;
    return { ...await run({ ...options, assertCurrent }), channel };
  } finally { db.close(); }
}

async function runInstaller() {
  try {
    const result = await installSelected(process.argv.slice(2));
    process.stdout.write(`${JSON.stringify({ ok: true, reasonCode: "INSTALL_ENGINE_READY", ...result })}\n`);
  } catch (error) {
    const reasonCode = typeof error?.reasonCode === "string" ? error.reasonCode : "INSTALL_INTERNAL_ERROR";
    const details = error?.details !== null && typeof error?.details === "object" ? error.details : {};
    process.stderr.write(`${JSON.stringify({ ok: false, reasonCode, ...details, error: String(error?.message ?? error) })}\n`);
    process.exitCode = 1;
  }
}

// The engine bundle also imports the verifier. Only the bootstrap entry runs installation.
if (import.meta.main && basename(process.argv[1]) === "install.mjs") void runInstaller();
