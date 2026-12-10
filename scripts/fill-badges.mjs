#!/usr/bin/env node
/**
 * Fills the make.fun badge URLs in README.md with the repository's GitHub
 * owner and name.
 *
 * The README follows how_to_submit.readme_template, which leaves {owner} and
 * {repo} for the entrant. The owner cannot be known before the repository
 * exists on GitHub, so it is filled here, after it does:
 *
 *   node scripts/fill-badges.mjs --owner <github-login> [--repo <name>]
 *
 * Runs offline, reads and writes README.md only, asks for no credential.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

function usage(message) {
  process.stderr.write(
    `${message}\n\nusage: node scripts/fill-badges.mjs --owner <github-login> [--repo <name>] [--dry-run]\n`
  );
  process.exit(2);
}

function flag(name) {
  const at = process.argv.indexOf(name);
  if (at < 0) return null;
  const value = process.argv[at + 1];
  if (value === undefined || value.startsWith("--")) usage(`${name} needs a value`);
  return value;
}

const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));

const owner = flag("--owner");
const repo = flag("--repo") ?? String(MANIFEST.name ?? "");
const dryRun = process.argv.includes("--dry-run");

if (owner === null) usage("--owner is required: the GitHub login that owns the repository");

// GitHub logins: letters, digits and hyphens, not starting or ending with one.
if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner)) {
  usage(`"${owner}" is not a GitHub login`);
}
if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo)) usage(`"${repo}" is not a repository name`);

const file = path.join(REPO_ROOT, "README.md");
const before = fs.readFileSync(file, "utf8");
const after = before.replaceAll("{owner}", owner).replaceAll("{repo}", repo);

const badges = after.match(/https:\/\/make\.fun\/badge\/[^)\s]+/g) ?? [];
if (badges.length !== 3) {
  usage(`expected the template's 3 make.fun badges in README.md, found ${badges.length}`);
}
const left = after.match(/\{(owner|repo)\}/g);
if (left !== null) usage(`placeholder left in README.md: ${[...new Set(left)].join(", ")}`);

for (const badge of badges) process.stdout.write(`badge ${badge}\n`);

if (dryRun) {
  process.stdout.write(`\ndry run: README.md not written (${owner}/${repo})\n`);
  process.exit(0);
}

fs.writeFileSync(file, after, "utf8");
process.stdout.write(`\nwrote README.md for ${owner}/${repo}\n`);
process.stdout.write("commit it before submitting: the check repo_readme reads that commit\n");