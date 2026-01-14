import { Octokit } from "octokit";

let octokit = null;
let owner = '';
let repo = '';

export function initGithub(token, username, repoName) {
    octokit = new Octokit({ auth: token });
    owner = username;
    repo = repoName;
}

async function getFileContent(path) {
    try {
        // Force no-cache to ensure we get latest SHA
        const { data } = await octokit.rest.repos.getContent({
            owner,
            repo,
            path,
            headers: {
                'If-None-Match': '' // Disable caching
            }
        });

        const content = atob(data.content); // Base64 decode in browser
        return {
            data: JSON.parse(content),
            sha: data.sha
        };
    } catch (error) {
        if (error.status === 404) return null;
        throw error;
    }
}

export async function getUserData(username) {
    if (!octokit) throw new Error("GitHub not initialized");

    const filename = `${username}.json`;
    const result = await getFileContent(filename);

    if (!result) {
        // Init new user locally
        return {
            username,
            notes: [],
            createdAt: new Date().toISOString()
        };
    }

    return result.data;
}

export async function saveUserData(username, data) {
    if (!octokit) throw new Error("GitHub not initialized");

    const filename = `${username}.json`;

    // Always fetch latest SHA before saving to avoid conflicts
    let sha = null;
    const current = await getFileContent(filename);
    if (current) sha = current.sha;

    await octokit.rest.repos.createOrUpdateFileContents({
        owner,
        repo,
        path: filename,
        message: `Update notes for ${username} (Web)`,
        content: btoa(JSON.stringify(data, null, 2)), // Base64 encode in browser
        sha: sha
    });

    return data;
}
