# Set up Village Elder for your family

You don't need to be a programmer, because Claude can do most of this with you. You do need a computer that stays on, and a Claude account that includes Claude Code.

## The easy way

1. Install [Claude Code](https://claude.com/claude-code) on the computer.
2. Download this repository. On GitHub, choose **Code**, then **Download ZIP**, and unzip it. If you use Git, clone it instead.
3. Open Claude Code in that folder and say:

> Read SETUP.md and set up Village Elder for my family. Explain each step in plain English before you do it, and ask me before anything goes online.

The rest of this page is what Claude will follow. You can also do it yourself.

## 1. Start with a made-up family

The connector needs Node.js 24.2 or newer.

    cd connector
    npm install
    npm test
    node people.js add "Test Parent" parent tests
    npm start

The `add` command prints a one-time sign-in link and a key, once. Open the link in a browser on the same computer. Try it with an invented child until you are comfortable with how it works, then delete `connector/local-data/`.

## 2. Create your family

Keep the real record in `data/`, which Git ignores. Set `STORE` to its full path whenever you run `people.js` or start the program:

    export STORE="/full/path/to/village-elder/data/family/store.json"
    node people.js add "Mom" parent tests
    node people.js add "Dad" parent weekly
    node people.js add "Rosa" nanny spanish

| Word | What it does |
| --- | --- |
| `parent` or `nanny` | Decides what the person can see and change. The table is in `connector/README.md`. |
| `tests` | Lets this parent add medical test results |
| `weekly` | Gives this parent a weekly summary of the things they want to follow |
| `spanish` | Talks to this person in Spanish, and saves in English |

Then tell Claude about each child: their birth date, allergies, naps and how you like things done. Claude saves it through the connector.

## 3. Connect each person's Claude

On the same computer, run this for each person's own Claude Code setup, with their key:

    claude mcp add --scope user --transport http village-elder http://localhost:8787/mcp --header "Authorization: Bearer THEIR_KEY"

Give each person a different key. The key is how Village Elder knows who is talking.

Don't give a helper an ordinary Claude Code session on your computer, because it can open any file you can. Use `connector/helper-agent.js`, which can use Village Elder and nothing else, in a separate account on the computer.

## 4. Use it from a phone

There are two ways:

- **An app that reaches Claude Code on your computer,** such as Paseo. The connector can then stay private to the computer.
- **A public address.** Put the connector behind HTTPS, for example with a Cloudflare Tunnel, and set `BASE_URL` to that address. Each person can then open their one-time link on their phone and add the app to their Home Screen, or add the address and their key as a connector in the Claude app. Anyone on the internet can reach the sign-in page, so treat each key like a house key.

Keep the program running with your computer's own service manager, such as `launchd` on a Mac or `systemd` on Linux. Pass it the same `STORE`, `BASE_URL` and `PORT` each time.

## 5. Set up the check-ins

Ask Claude to follow `guides/check-ins.md`. Any app that can start Claude on a schedule will do. The connector can also send phone notifications by itself, as `connector/README.md` explains.

## 6. Make it yours

- **Experts.** Edit `connector/experts.js` to choose whose advice the app draws on. Set `FAMILY_NOTES` to your `data/` folder so that it can also use your own books and notes.
- **Sources.** Edit `resources/` so that it lists the people and books your family trusts. Keep the medical guidance as the baseline.
- **Email.** If you connect a parent's email, follow `guides/email.md`, and keep it read-only.
- **Story times.** Ask Claude to follow `guides/story-times.md`. It finds the libraries near you and remembers them in `data/`.
- **Your own books.** Keep copies you own in `data/library/`. Never add them to a public repository.

## Before you rely on it

- **Keep a second copy.** The connector saves 30 daily copies, but on the same computer. Put an encrypted copy somewhere else.
- **Check what is public.** Before you share changes, make sure that nothing about your family is outside `data/`.
- **Know how to remove someone.** `node people.js remove "Rosa"` ends their access at once.
- **In an emergency, call for help.** Don't wait for an AI to answer.
