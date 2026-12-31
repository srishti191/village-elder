# Village Elder for one family

Parents and a nanny share one record of the children. Each person signs in separately, and can add updates by talking to Claude or by using a simple page on their phone. It is meant for one family. The full setup, step by step, is in [`SETUP.md`](../SETUP.md).

| | Parents | Nanny |
|---|---|---|
| Add meals, illness, poops, outings and other updates | Yes | Yes |
| See allergies, growth, care instructions and the week's plan | Yes | Yes |
| Add a height, a weight or an allergy | Yes | Yes |
| Add appointments and see them | Yes | Yes |
| Cancel appointments | Any | Only their own |
| Add to the shopping list and see it | Yes | Yes |
| Mark things as ordered | Yes | No |
| Remove an allergy | Yes | No |
| Write care instructions and plans, and add children | Yes | No |
| See updates marked "parents only" | Yes | No |
| See test results | Yes | Only the plain summary, if there is one |
| Add test results | Only a parent given that ability | No |
| Remove updates | Any | Only their own |

When two people describe the same meal, poop or story time, the second is told about the first, and both accounts can be kept. One parent can't change an instruction the other wrote, or remove an allergy someone else added, without saying that both parents agree.

## How it works

Claude connects through MCP, a shared standard for giving AI assistants new abilities. `tools.js` defines those abilities, `app.js` checks who is asking, `page.js` draws the pages, `rules.js` holds the safety checks, `storytimes.js` reads the library calendar and `store.js` saves the records.

## Try it

Run `npm install`, then give people access:

    node people.js add "Mom" parent tests
    node people.js add "Dad" parent weekly
    node people.js add "Rosa" nanny

The word `tests` lets that parent add test results, and `weekly` sends that parent a Sunday summary. Each command prints a private link for the web page and a key for Claude. Both are shown once. `node people.js remove "Rosa"` ends that person's access. Don't run these commands at the same moment that someone is saving an update.

Start the program with `npm start`. To connect Claude Code, run:

    claude mcp add --transport http village-elder http://localhost:8787/mcp --header "Authorization: Bearer THE_KEY"

`npm test` runs the checks. Records are saved in `local-data/`, which Git ignores, or in the file named by `STORE`.

## People talk, and the program sorts

The app is a private web page that anyone with access can save to their phone's Home Screen. One large microphone button is on every screen, and the tabs are only for reading: today for everyone, and one tab for each child. It has no fields, and no screen should ever add one.

People use the same button to say what happened, add or cancel an appointment, ask for something to be bought, ask a question, correct a mistake or move their reminder. Parents can also give lasting instructions and say what they have ordered. The words are saved first and sorted afterwards, so a failure never loses them. The app then shows what was saved, with one button to undo it. It asks at most one question, and only when a child's health or safety depends on the answer. Open screens update by themselves every few seconds.

`ui.js` runs on the phone and `state.js` decides what each person sees. `listen.js` receives the recording. `local-ai.js` turns it into words on this computer, deletes it and sends the words to Claude. Claude has no tools there and can only answer in a fixed shape, which `organise.js` checks before saving. Only the speaker can see their exact words, which are deleted after a week.

This needs `ffmpeg`, `handy-transcribe` and a signed-in `claude` command on the computer. Add the word `spanish` when giving someone access, and Village Elder listens and replies in Spanish but saves in English. Their app is in that language too, using translations that are made once and kept.

## A helper's own agent

`helper-agent.js` starts a Claude that can use Village Elder and nothing else, for a nanny or another helper. It can stand in for the `claude` command in an app such as Paseo, and options chosen in that app can't loosen it. It limits the agent, not the app around it. If the app can also open files or terminals, give the helper a separate account on the computer.

## The weekly summary

A parent can ask for a weekly summary of the things they care about, which arrives on Sundays at noon unless they change it. They say what they want to know, in the app or to Claude. `weekly.js` answers from the family's records only, and says so when the records don't have the answer. Add the word `weekly` when giving a parent access to turn it on from the start.

## Reminders

Each person can turn on phone notifications in the app, and change the time by saying so. The nanny starts with 3 PM on weekdays, and parents with 8 PM every day. The notification opens the app. It never mentions a child, because it appears on a locked screen. On an iPhone, the page has to be saved to the Home Screen first.

`push.js` sends them through Apple's, Google's, Mozilla's or Microsoft's notification service, using the `web-push` package. The times follow the clock of the computer that runs the program.

## Limits

It has no photos yet. Phones can't reach it until it has a public HTTPS address, which is set with `BASE_URL`. Before that, review the security. Anyone who gets a person's link or key can sign in as them until they are removed.

Before the first change each day, a copy of the record is saved in a `backups` folder beside it, and the newest 30 are kept. To restore one, stop the program, copy it over the record and start the program again. The copies are on the same computer, so keep another copy somewhere else.

Story times are off until you choose your own library. [`guides/story-times.md`](../guides/story-times.md) explains how.

The meal checks look for words that suggest an allergen or a common choking hazard. They can miss things, so a person must still check labels and how food is cut.
