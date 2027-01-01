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
| Change the shopping list and mark things as bought | Yes | Yes |
| Correct a height or weight | Yes | No |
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

The word `tests` lets that parent add test results, and `weekly` sends that parent a Sunday summary. Each command prints a link for the app and a key for Claude. Both are shown once. The link works once, within three days: it signs in one phone, shows how to add the app to the Home Screen, and then stops working, so it can't be passed on. `node people.js link "Rosa"` makes a new one, and `node people.js sign-out "Rosa"` signs out all of that person's phones. A parent can also ask their Claude to do either. `node people.js remove "Rosa"` ends that person's access. Don't run these commands at the same moment that someone is saving an update.

Start the program with `npm start`. To connect Claude Code, run:

    claude mcp add --transport http village-elder http://localhost:8787/mcp --header "Authorization: Bearer THE_KEY"

`npm test` runs the checks. Records are saved in `local-data/`, which Git ignores, or in the file named by `STORE`.

## People talk, and the program sorts

The app is a private web page that anyone with access can save to their phone's Home Screen. One large microphone button is on every screen. It has no fields, and no screen should ever add one.

The front pages are only for what to do now, and they are kept very short so that people use them. A baby's page has two skills to practice and up to three library story times to choose from. An older child's has one physical skill and one emotional skill, and the latest word from daycare. A pet's has one five-minute game. What must not be forgotten is at the top, as small buttons, and appointments are at the bottom with the days left, however far off they are. A parent can ask their own Claude for different cards, with `choose_front_cards`.

Everything to do has a box that anyone can check, which shows who did it. A card that was done is replaced the next morning. One that nobody did stays for two days and is then replaced with something easier or different. Changing the focus replaces the cards at once.

Errands holds the library books to take back and the shopping: a list for groceries, one for the children's things and one for the cook. Everything else is in the menu: things to talk about, step-by-step plans, the week, growth, meals, games, milestones and more.

Chat is one conversation. People say how the day went or ask for advice in the same place, and the app sorts out which it was. Everyone sees what was saved about the children, whoever said it. Only the speaker sees their own words, their questions, the answers, and anything they said about how they feel.

The menu has a button to sign out. The server's log says who opened the app and when a visitor without a key was stopped, and never holds a key.

The Breathe button on every page leads one minute of slow breathing, for whoever is looking after the children when it all gets too much. It then says what to do first when they go back.

`today.js` writes the cards early in the morning from the last ten days, the experts' advice, the story times and whatever the parents say they want to focus on. A teacher's report about something a child finds hard, such as taking turns, sets that child's skill for the week. When a parent changes the focus, that child's page is rewritten. Everyone reads the cards, so they are made only from what everyone may see. Daily reminders and plans are added by a parent through their own Claude, with `save_daily_reminder` and `save_plan`. A reminder can be kept between the parents.

The daily question goes to each person once a day, or once a week for a parent who gets the weekly summary. It appears in the app and never as a notification. While someone is talking, the screen suggests a few things they could mention.

People use the same button to say what happened, add or cancel an appointment, ask for something to be bought, ask a question, correct a mistake or move their reminder. Anyone can change the shopping list or say what was bought. Parents can also give lasting instructions. The words are saved first and sorted afterwards, so a failure never loses them. The app then shows what was saved, with one button to undo it. It asks at most one question, and only when a child's health or safety depends on the answer. Open screens update by themselves every few seconds.

`ui.js` runs on the phone and `state.js` decides what each person sees. `listen.js` receives the recording. `local-ai.js` turns it into words on this computer, deletes it and sends the words to Claude. Claude has no tools there and can only answer in a fixed shape, which `organise.js` checks before saving. Only the speaker can see their exact words, which are deleted after a week.

## The family's dictionaries

Speech models misspell unusual names, products and dishes, so the app keeps a dictionary for each language people speak to it in. Each person uses and teaches only the one for their own language. The names of the family are always included. In English, so are the daily reminders and the shopping list. Keep the list short, because the model may otherwise read it out instead of listening. If that happens, the app notices and listens again with fewer words. Spanish starts with everyday words for looking after children.

Wrong versions that never mean anything else are always replaced. Ordinary words, such as "we" for a name that sounds like it, are judged from the rest of the sentence. The sorter can only put in words the family uses, so it can't reword what someone said.

The app learns a mistake when it happens a second time, or straight away when someone says "that's wrong, I meant Leo". Only the word and its wrong version are kept, never the note. The menu shows each dictionary, where a parent can take things out, and what they take out isn't learned again. Parents can also teach it through their own Claude with `save_word`. The code is in `dictionary.js`.

## Expert advice

Anyone can ask a question with the same button, such as what to do next when potty training stalls. The answer appears in Chat, with the names of the experts it is based on. `experts.js` lists those experts and their public sites, and holds short tips for each age, written in our own words. Change the list to the people your family trusts. If one of them should lead on a subject, give them `leads`, and `book` if you have their book.

`elder.js` writes the answers. It gives Claude the child's recent record, the tips and passages from your family's own books, and lets it search only the listed experts' sites. To use your own books and notes, set `FAMILY_NOTES` to the folder that holds them. A parent's question may use the notes about each child. A nanny's question uses only the books. The answers support a family's judgement and aren't medical care.

The menu also has ideas for each age, and the milestones from the Centers for Disease Control and Prevention, which are in `milestones.js`. Tapping a milestone changes it between not yet, working on it and doing it.

## Email

The app can read a few kinds of email for a parent: notes from daycare, receipts that show what was bought, and notices from the library about books that are due. For the library, set `MAIL_LIBRARY` to the address its notices come from. It is off until you set `MAIL_ACCOUNT`, and it needs the `gog` command signed in to that account. `mail.js` lists the only senders it asks for, and it opens each message in read-only mode. It checks once a day, at about 3 AM, and saves dates, notes about the children and the food and children's things that were bought. It leaves out medicine and personal purchases. The sign-in itself may allow more than the program uses, so keep the computer safe.

## Pets

A parent can add a pet by asking their own Claude. The pet gets its own page with its details, weights, and the dates its vaccines, tests and exams were last done and are next due. After that, anyone can say that something was done. A job that comes around every few months, such as making a batch of food, goes to the top of the page when it is due and sets its own next date. Facts can be marked for parents only. A parent can also ask Claude to change the color of a child's or pet's page.

## What it needs

Listening and sorting need `ffmpeg`, `handy-transcribe` and a signed-in `claude` command on the computer. Add the word `spanish` when giving someone access, and Village Elder listens and replies in Spanish but saves in English. Their app is in that language too, using translations that are made once and kept.

## A helper's own agent

`helper-agent.js` starts a Claude that can use Village Elder and nothing else, for a nanny or another helper. It can stand in for the `claude` command in an app such as Paseo, and options chosen in that app can't loosen it. It limits the agent, not the app around it. If the app can also open files or terminals, give the helper a separate account on the computer.

## The weekly look at how it is used

`usage.js` counts how often each person opens the app, speaks and checks things off, and which cards were done or ignored. It keeps only counts, for 90 days, and never anyone's words. A parent's Claude reads them with `read_usage`, so that the family can change what the pages show. Tell everyone who uses the app that it is counted. Low numbers mean that the app needs to be more useful, not that someone did something wrong.

## The weekly summary

A parent can ask for a weekly summary of the things they care about, which arrives on Sundays at noon unless they change it. They say what they want to know, in the app or to Claude. `weekly.js` answers from the family's records only, and says so when the records don't have the answer. Add the word `weekly` when giving a parent access to turn it on from the start.

## Reminders

The program can send each person a phone notification at a time they choose, but the app doesn't have a button to turn this on at the moment. The notification opens the app. It never mentions a child, because it appears on a locked screen. On an iPhone, the page has to be saved to the Home Screen first.

`push.js` sends them through Apple's, Google's, Mozilla's or Microsoft's notification service, using the `web-push` package. The times follow the clock of the computer that runs the program.

## Limits

It has no photos yet. Phones can't reach it until it has a public HTTPS address, which is set with `BASE_URL`. Before that, review the security. Anyone who gets a person's link or key can sign in as them until they are removed.

Before the first change each day, a copy of the record is saved in a `backups` folder beside it, and the newest 30 are kept. To restore one, stop the program, copy it over the record and start the program again. The copies are on the same computer, so keep another copy somewhere else.

Story times are off until you choose your own library. [`guides/story-times.md`](../guides/story-times.md) explains how. The app then checks the calendar twice a day and shows the next eight days, leaving out times that clash with naps and school. Set `LIBRARY_NEARBY` to list only the closest branches.

The meal checks look for words that suggest an allergen or a common choking hazard. They can miss things, so a person must still check labels and how food is cut.
