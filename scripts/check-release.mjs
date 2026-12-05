import { appendFile, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

// Only a confirmed 404 means missing. Authentication, network and registry
// failures must stop the release rather than trigger a publication.
export async function releaseNeeded({ name, version, repository, token, fetcher = fetch }) {
	const registry = await fetcher(
		`https://registry.npmjs.org/${encodeURIComponent(name)}/${encodeURIComponent(version)}`,
		{ signal: AbortSignal.timeout(30_000) },
	);
	if (registry.status === 200) {
		const published = await registry.json();
		if (published.name !== name || published.version !== version) {
			throw new Error("Unexpected npm registry response");
		}
		return false;
	}
	if (registry.status !== 404) {
		throw new Error(`npm registry returned HTTP ${registry.status}`);
	}
	const tag = await fetcher(
		`https://api.github.com/repos/${repository}/git/ref/tags/v${encodeURIComponent(version)}`,
		{
			headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
			signal: AbortSignal.timeout(30_000),
		},
	);
	if (tag.status === 200) return false; // Already staged; awaiting npm approval.
	if (tag.status !== 404) throw new Error(`GitHub returned HTTP ${tag.status}`);
	return true;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const { name, version } = JSON.parse(await readFile("package.json", "utf8"));
	const needed = await releaseNeeded({
		name,
		version,
		repository: process.env.GITHUB_REPOSITORY,
		token: process.env.GH_TOKEN,
	});
	await appendFile(process.env.GITHUB_OUTPUT, `needed=${needed}\nversion=${version}\n`);
	console.log(`${name}@${version}: ${needed ? "ready to release" : "already published or tagged"}`);
}
