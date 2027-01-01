# Village Elder

It takes a village to raise a child. Village Elder is an AI helper for the village: the parents, the nanny and anyone else a family trusts. Everyone talks to their own Claude, and every Claude shares one memory of the children.

Someone says, "She ate most of her pasta, he had a fever after lunch, and we're almost out of wipes." Village Elder sorts that into the right child's record and the shopping list. Later, another parent asks how the day went and gets the answer.

## The design on two pages

These pages show the app, how a voice note becomes a saved record, and how the models were chosen and tested. They are also a [PDF](docs/village-elder.pdf). The screens are real, with every name changed.

![The app's screens, and the six steps from talking to an updated app](docs/page-1.png)

![The test recordings, the results for each speech model, security, cost and what comes next](docs/page-2.png)

## What it does

- **Remembers** meals, poops, illness, growth, likes, new skills and how the parents want things done.
- **Gives each person the right access.** A nanny can add updates and see the plan, but can't see test results or notes marked for parents only.
- **Answers questions with expert advice,** naming the parenting experts each answer is based on. You choose the experts, and you can add your own books.
- **Plans** meals, activities and library story times, and checks meals for recorded allergies and common choking hazards.
- **Looks after pets too,** with their vaccines, exams and weights.
- **Shows a few things for today** for each child, and keeps everything else in a menu.
- **Looks back and ahead each week,** with how each child's week went, one focus and a few expert tips.
- **Gives the grown-ups a quiet minute.** The Breathe button has a slow breath, and a quotation, a grounding exercise and a small way to rest that change each day.
- **Asks how the day went,** and lets people just talk.

It supports a family's judgement. It isn't medical care, and its safety checks can miss things.

## What is in here

| Folder or file | What it holds |
| --- | --- |
| `CLAUDE.md` and `AGENTS.md` | How the Village Elder behaves. The two are the same, for different AI apps. |
| `guides/` | How to do particular jobs, such as finding what matters in school emails |
| `resources/` | Trusted sources on sleep, food, behaviour, constipation and potty training |
| `connector/` | The program that keeps the shared memory and checks who is asking |
| `docs/` | The two-page design |
| `SETUP.md` | How to set it up for your own family |

## Your family's information stays yours

This repository doesn't name any real child. When you set it up, everything about your family goes into a folder called `data/` on your own computer, which Git ignores. When someone asks Claude a question, the parts of the record needed for the answer are sent to Claude.

Books, courses and guides are copyrighted, so only links and short descriptions are here. This project isn't affiliated with any of the authors or organisations it lists.

To begin, open [`SETUP.md`](SETUP.md).
