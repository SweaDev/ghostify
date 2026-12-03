# Ghostify v5: the open page

v4 (`specs/SPEC-v4.md`) gives feed items actions and lists. v5 lets you keep **the page you have open**, on any site, in the same lists, right from the popup.

## Features

- **Page card.** The popup shows a card for the open tab between the site row and the tabs: its thumbnail, title, site, kind and a chip saying whether it is a **feed item** (a page a set-up site's feed may show) or a **feed page** (a feed itself). It is hidden on tabs that are not web pages.
- **Four lists.** Labelled buttons put the page in **Bookmarked**, **Later**, **Snoozed** (the usual snooze times) or **Ghostified**. Ghostified keeps the tab open; for a page that no feed shows it simply means dealt with.
- **Saved state.** Once saved, the button of the page's list is filled and named after it ("Bookmarked", or the snooze end). Clicking it removes the page, with Undo; clicking another button moves the page there.
- **One record per item.** A page that a set-up site's feed shows is the same record as that feed item: saving the page also hides it in the feed, and a feed item saved earlier shows its list on the card.
- **Any page.** Pages of sites that are not set up are saved too; they are in every list, search and the reader like any item.
- **Offline copy.** By default only the page's details are saved (title, image, author, kind, date, media). An "Offline copy" checkbox on the card also keeps its readable article from the open tab, so the reader works without loading the page again; Settings → General sets the checkbox's default.
- **Wider popup.** The popup is 420 px wide so the four labelled buttons fit.

## Ownership
feedgrab 0.10.0 (`describePageItem`, feedgrab T57) says what the page is for the site's profiles and which item id its feeds give it. Ghostify reads the open tab, stores the page, and draws the card.
