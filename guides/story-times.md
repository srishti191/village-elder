# Finding story times for a family

Most public libraries run free story times for babies, toddlers and preschoolers. Use this guide when a parent asks what is on, or when you write the week's plan.

## The first time

Ask the parent two things: which town they are in, and how far they are happy to travel. Then:

1. Search for the public libraries nearby. City and county libraries are often separate systems with separate calendars, so check for both.
2. Find each library's own events calendar. Look for a page called Events, Calendar or Storytime.
3. Save the libraries and their calendar links in `data/`, so that nobody has to look for them again. Where a family goes each week is private, so never write it anywhere else.

## Each week

1. Open each calendar for the days you need, and filter for story times or for the children's ages. Read the calendar every time. Never rely on last week's times, because sessions are cancelled around holidays and between seasons.
2. Look up each child's age, naps and busy times. Leave out sessions that clash, allowing time to get there and home again.
3. Check who each session is for. A baby session may not admit an older brother or sister, and some are only for babies who aren't walking yet.
4. Note anything that would spoil a trip: tickets, sign-up, a limit on numbers, a language other than the family's, or a session held away from the library.
5. If a calendar won't open or two details disagree, say so. Never fill the gap with a guess. If a library's website refuses automated visits, don't work around it. Give the parent the link to check for themselves.

## How to write the list

Group the sessions by day, with the soonest first. Give the library, the name of the session, the time and the ages. For example:

> **Tuesday**
> - Maple Library, Toddler Storytime, 10:30–11:00 AM (ages 1–2, free tickets from 10:00 AM)
> - Oak Library, Family Storytime, 11:00–11:30 AM (all ages)

Mark the sessions that suit the youngest child. Say when a day has none, and name any library you couldn't check. Suggest one or two favourites if the parent wants help choosing, and remind them to check with the library before they go.

Afterwards, if someone says that they went, save it as a story time in the shared memory.

## Letting the connector look them up

If the library's catalogue address ends in `bibliocommons.com`, the connector can read its calendar and leave out times that clash with naps. Many libraries in the United States and Canada use this service.

1. Open the library's catalogue and look at the address. In `https://example.bibliocommons.com`, the system is `example`.
2. Note how the calendar writes the name of each branch you want.
3. Set these before starting the connector:

        export LIBRARY_SYSTEM="example"
        export LIBRARY_BRANCHES="Maple,Oak"

4. Restart it, then ask Claude, "What story times are on this week?"

Until these are set, the connector has no story time tool, and Claude follows the steps above by hand.
