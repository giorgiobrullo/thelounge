import crypto from "crypto";
import fs from "fs";
import path from "path";
import {execSync} from "child_process";
import pkg from "../package.json";

let _gitCommit: string | null | undefined;
let _gitCommitFetched = false;

export function getGitCommit(): string | null {
	if (_gitCommitFetched) {
		return _gitCommit ?? null;
	}

	_gitCommitFetched = true;

	try {
		_gitCommit = execSync("git rev-parse --short HEAD", {
			encoding: "utf-8",
			timeout: 2000,
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();
	} catch {
		// Not a git repository or git is not installed - fall back to the
		// .git-commit file baked in during the Docker build.
		try {
			// Resolve from the app root rather than a relative hop: this file
			// compiles to dist/server/version.js, so ".." would land in dist/.
			_gitCommit = fs
				.readFileSync(path.resolve(__dirname, "..", "..", ".git-commit"), "utf-8")
				.trim();
		} catch {
			_gitCommit = null;
		}
	}

	return _gitCommit;
}

export function getVersion(): string {
	const gitCommit = getGitCommit();
	const version = `v${pkg.version}`;
	return gitCommit ? `source (${gitCommit} / ${version})` : version;
}

export function getVersionNumber(): string {
	return pkg.version;
}

let _cacheBust: string;

// Mirrors getVersionCacheBust() in vite.config.mts
export function getVersionCacheBust(): string {
	if (!_cacheBust) {
		const hash = crypto.createHash("sha256").update(getVersion()).digest("hex");
		_cacheBust = hash.substring(0, 10);
	}

	return _cacheBust;
}
