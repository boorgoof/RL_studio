# RL Studio security

The site is static. Any value delivered to the browser is public. Sign-in only uses the Supabase Project URL and Publishable key. The Google OAuth secret must be set directly in the Google provider on Supabase. Keep Row Level Security enabled on the user table. See the [cloud guide](docs/cloud.md).

## Before a commit

After each clone, run `node scripts/install-hooks.cjs` once with Node.js 22 or later. The local check uses the file versions in the Git index. If a file is blocked, remove it from the index and fix it. The hook does not overwrite hooks that are already installed.

- `node scripts/check-secrets.cjs` checks the content of the next commit.
- `node scripts/check-secrets.cjs --history` checks the files of the commits reachable from local Git references.
- `node tests/security.cjs` tests the check with made-up data.

The check looks for sensitive names and common formats. It does not recognize every possible secret, personal data, commit messages or encoded content. Always review `git diff --cached`. On GitHub also check [Secret scanning and Push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection). The check in the workflow runs after the push: it can stop the deploy, but not the upload to the repository.

## If a credential is published

Revoke or rotate the credential with its provider right away and check the usage logs. Remove the value from the files and consider [cleaning the history](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository). A new commit or a rule in .gitignore does not delete earlier copies. Never include credentials in issues, screenshots or support requests.
