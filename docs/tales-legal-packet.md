# Nightaroo: questions for counsel (legal packet, NR-6)

**This document is not legal advice.** It describes what the product plans to do and asks questions. It says
nothing about what the law requires or allows. The owner records each decision, with its date, in
`docs/PLAN.md` (decisions list) and on the owner desk. Nobody has sent this document yet: the owner sends it.

- To: Omer Hanegbi or Omri Siri (the legal contacts).
- From: the owner. Prepared 2026-12-09 by slice NR-6. Source design: `docs/nightaroo-in-zimpost.md`.
- Name: "Nightaroo" is provisional. The product lives inside the Zimpost site at `zimpost.com/tales/` until a
  domain is bought.

## What Nightaroo is, in five sentences

Nightaroo is a bedtime-story app. A relative records their own voice reading a story, one line at a time. A
parent sends the child a link, and the child presses play while the words light up in time with the voice.
There is no child account, no name field for the child, no analytics and no advertising. At first only the
owner makes a family (the test group is 10 to 20 families the owner chose); later the owner may open it wider.
Slices NR-2 to NR-17 in `docs/PLAN.md` list the work; the gates below say which slices wait.

## The data, in one table (facts about the product as designed, not yet built)

| Data | Where it is made | Where it goes | What our server can read | How long it is kept | How it is deleted |
|---|---|---|---|---|---|
| Voice recordings of a relative, one clip per line | The relative's phone | Locked (encrypted) on the phone, then uploaded to one private Cloudflare R2 bucket | Locked bytes, size and time. It cannot play the voice. | Planned: until a family member with the manage link deletes the story. No automatic expiry is built. The retention period is a question below. | "Delete" removes the audio from R2 and kills every link to that story. "Delete everything" removes the whole family. |
| Family-written story text (may contain a child's name) | The parent's phone | Locked on the phone, then uploaded the same way | Locked bytes and size | As above | As above |
| Word timings of a recording | The parent's phone | Locked and uploaded with the clips | Nothing readable | As above | As above |
| Link tokens (manage, record, play) | Made by our server when a family is created | Stored only as a one-way hash in R2; the token travels as a request header | The hash only | Until the family is deleted | With the family |
| Story keys (the lock keys) | The parent's phone | Only inside the link's fragment, which the browser does not send to our server | Nothing | In the links the family holds | The key cannot be recovered by us; deleting the story removes the locked data |
| Public-domain tales and pictures | Chosen by us | Downloaded by the phone from our server | Which story file was fetched | Part of the site | We remove the file |
| Anything about the child | None collected | None | None | None | None |
| The phone's internet address | The network | Seen by Cloudflare with every request | Our Functions do not log it. Cloudflare's own logging follows Cloudflare's terms. | Cloudflare's terms | Cloudflare's terms |

Also true: whoever holds a link can play (play link) or add lines (record link) to that story; the messaging app
a family uses to send a link sees the link like any message. A play link cannot write or delete. Hosting is
Cloudflare Pages and R2 under the owner's account. The family test kit and feedback form (NR-16) are planned
to store no child data.

A reference practice, labelled **reference, not legal advice**: Yoto lets relatives record in a family account
and the parent chooses which recording reaches the child; the child only plays a card. Sources:
[record your own stories](https://support.yotoplay.com/en-US/record-your-own-stories-11557),
[make a card from recordings](https://support.yotoplay.com/en-US/make-a-card-from-your-own-recordings-and-create-playlists-21683).
This is cited as a product pattern only.

---

## Gate G-CHILD: child data

**What Nightaroo plans to do.** A child (the age range is not yet fixed) opens a
play link and listens. The app collects no account, name, age, location, usage data or analytics about the child.
A parent may type a story that mentions the child's name; that text is locked on the phone before upload. The
child's device keeps only play links and offline copies of stories.

**Questions for counsel**

1. Given the facts above, does Nightaroo count as a service directed to children, in each of: the United States, the United Kingdom, the European Union, Israel? Which framework applies in each (the design names COPPA, the UK Children's Code and GDPR Article 8 as items to ask about)?
2. Which age range may the owner state as the audience, and what follows from each choice?
3. Does a story text typed by a parent that contains a child's name count as child data held by us, given that we store it only as locked bytes we cannot read?
4. Does a parent's act of sending a play link to a child make the parent or Nightaroo responsible for anything toward the child?
5. If a household member under the age of consent writes or records a story, is anything different? (Slice NR-14 lets family members write stories.)
6. What must the privacy page (NR-15) say to a parent about the child, and in what languages (English and Hebrew are planned)?
7. Does a test with 10 to 20 families, chosen by the owner, change any answer above?
8. Which records or notices, if any, must exist before a real child uses the player?

**Slices that wait:** NR-12 (calm child player), NR-14 (family-written stories), NR-16 (family test kit); ideas NR-I6 and NR-I8.

| Answer (counsel) | |
|---|---|
| Name of who answered | |
| Date | |
| Owner's decision recorded (PLAN decision number and date) | |

---

## Gate G-VOICE: family voices stored on our server

**What Nightaroo plans to do.** Each recorded line is locked on the recording relative's phone and uploaded to a
private Cloudflare R2 bucket as soon as it is recorded. Our server holds only locked bytes, sizes and times, and
hashes of link tokens. The lock keys never reach our server. A story and all its audio can be deleted at any time
by the family with the manage link; "Delete everything" removes the whole family. No expiry is built yet.

**Questions for counsel**

1. Is a voice recording of a relative personal data (or any other protected kind of data) in each of: the United States, the United Kingdom, the European Union, Israel? Does the answer differ for data we cannot read because it is locked on the phone?
2. Who is the controller or responsible party for the recordings: the owner, the recording relative, the parent, or more than one? Does that change in the test phase compared with a later public phase?
3. Is Cloudflare a processor or service provider here? What agreement with Cloudflare, if any, is needed, and does the owner's existing account terms cover it?
4. Where in the world may the R2 bucket be located, and are there limits on location for families in the United Kingdom, the European Union or Israel? Who makes that choice and where is it recorded?
5. What retention period should the privacy page promise (for example until the family deletes, or an automatic end after a stated time), and what must happen to locked backups or Cloudflare-side copies after deletion?
6. What may the privacy page say about deletion ("removed at once", "links stop working") without overstating what happens inside Cloudflare?
7. If a relative asks that their voice be removed, who receives and answers the request, and how can it be done when the owner cannot identify whose voice a locked clip is?
8. Does a recording relative who is not the parent need to be told anything before recording, and where is that shown (see also G-CONSENT)?
9. Is anything different about a voice that could identify a person in a way a written name does not (for example voice as biometric data)? Does the plan to estimate word timings from text, with no voice analysis, change the answer?
10. What must the owner do if a locked clip is lost, or a link leaks (notification, record, contact)?

**Slices that wait:** NR-8 to NR-11, NR-13 to NR-16 (recorder, upload, playback, sharing, privacy page, retention).

| Answer (counsel) | |
|---|---|
| Name of who answered | |
| Date | |
| Owner's decision recorded (PLAN decision number and date) | |

---

## Gate G-BOOKS: book rights

**What Nightaroo plans to do.** Ship three English tales as text and pictures (NR-7) and one Hebrew story (NR-13),
each text and each picture backed by at least three independent sources recorded in a `SOURCES.md` file. The
design prefers texts and pictures the owner believes are out of copyright or free to reuse, and the owner's own
writing. Translations, editions and illustrations are separate works with their own owners. Reading a
shop-bought book aloud and recording it is an idea only (NR-I1), not planned for the first release.

**Questions for counsel**

1. What evidence is enough to show that a tale text is free to ship in each of: the United States, the United Kingdom, the European Union, Israel (author's death date, first publication, edition)? Is the three-source rule on top of that a useful record or insufficient?
2. A text may be free in one country and not in another. Which countries should the rule be satisfied in, given that families may open the site from anywhere?
3. Which specific translations or editions of a public-domain tale may be used? How should the owner treat a modern translation, a modern retelling, and the owner's own retelling of an old story?
4. For pictures: what must a picture's source state (artist, date, licence) before it ships? Are public-domain illustrations from a museum or library collection treated differently from a photograph of an old page?
5. For the Hebrew story: which texts count as free to ship, and does the owner's own original story need anything beyond the owner's authorship note?
6. Is the owner allowed to publish a recording of someone reading a story whose text is free, and who holds rights in the recording (the relative, the owner)? (Related to G-CONSENT.)
7. May a relative read a shop-bought book aloud into Nightaroo for their own family to hear (idea NR-I1)? What would the answer depend on?
8. What notice, credit or takedown contact must be shown, and where?

**Slices that wait:** NR-7, NR-13 (if not our own text), NR-16; idea NR-I1.

| Answer (counsel) | |
|---|---|
| Name of who answered | |
| Date | |
| Owner's decision recorded (PLAN decision number and date) | |

---

## Gate G-CONSENT: who agrees, and how it is recorded

**What Nightaroo plans to do.** The owner creates a family and gets a manage link. The owner or a parent sends a
record link to a relative; the relative records; the parent sends a play link to the child. There is no account,
email or password and no signed form. Today the design has no screen where anyone ticks an agreement: whoever
opens a link can use it. Nothing is stored about who agreed to what.

**Questions for counsel**

1. Who must agree to what: the relative who records, the parent who holds the manage link, the owner as operator, the child, anyone else whose voice or name may appear?
2. In which form must each agreement be given (a screen with a statement and a button, a typed name, something else), and in which languages?
3. How may an agreement be recorded without accounts or personal data on our server? Is a note on the device enough, or must we store something? If something is stored, what is the minimum and who may read it?
4. Does a parent need to agree separately for each story, once per family, or once per relative?
5. How is an agreement withdrawn, and what must happen to recordings already made by that relative and already shared?
6. Who decides when two family members disagree (for example a relative wants a recording deleted and the parent wants to keep it)?
7. For the test families chosen by the owner, is a different form of agreement acceptable than for a wider release, and what must the test kit (NR-16) say?
8. Does the owner as operator need any record of the test families (names, agreement dates), and where may it be kept?

**Slices that wait:** NR-9 (upload), NR-11 (share flow), NR-16 (family test kit): every slice that lets a family other than the owner record or share.

| Answer (counsel) | |
|---|---|
| Name of who answered | |
| Date | |
| Owner's decision recorded (PLAN decision number and date) | |

---

## Count and summary

| Gate | Questions |
|---|---|
| G-CHILD | 8 |
| G-VOICE | 10 |
| G-BOOKS | 8 |
| G-CONSENT | 8 |
| Total | 34 |

| Gate | Blocks |
|---|---|
| G-CHILD | NR-12, NR-14, NR-16; ideas NR-I6, NR-I8 |
| G-VOICE | NR-8, NR-9, NR-10, NR-11, NR-13, NR-14, NR-15, NR-16 |
| G-BOOKS | NR-7, NR-13 (if not our own text), NR-16; idea NR-I1 |
| G-CONSENT | NR-9, NR-11, NR-16 |

NR-2 to NR-6 carry no gate and start without any answer. After counsel answers, the owner records each decision with its
date in `docs/PLAN.md`, and the waiting slices can start.
