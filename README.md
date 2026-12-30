# New Year Surprise 2027

A personal, interactive New Year gift in the form of a website. Stars gather into "2027", a countdown runs to midnight in Bangladesh, and there are photo memories, a letter, a gift box to open, and a reply form that sends the answers to you.

It is fully static: HTML, Tailwind CSS 4, vanilla JavaScript, GSAP and Canvas, built with Vite and hosted on Netlify. Replies are saved to a Supabase table; there is no server to run.

## Make it yours

Everything personal is in **`src/js/config.js`**.

| Setting | What it changes |
| --- | --- |
| `recipientName` | Their name, in the opening, the letter and the celebration. Leave empty to skip it. |
| `senderName` | Your name, signed under the letter. Leave empty to skip it. |
| `scrollHint` | What the little waving character says. |
| `greeting` | The line shown under the stars during the opening. |
| `memories` | Photos, titles and captions. Add or remove as many as you like. |
| `message` | The letter. Wrap words in `*asterisks*` to make them glow. |
| `gift` | The hidden message inside the box. |
| `music` | Your own track, or the built-in music box. |
| `countdown.celebrationMessages` | Lines shown after midnight. |
| `supabase` | Where replies are saved. See below. |
| `footer` | The last line on the page. |

### Photos

1. Put your pictures in `public/images/`.
2. Set `image: '/images/your-photo.jpg'` in the config, and update `alt`, `title` and `caption`.

Resize photos to about 1600px on the long side and save them as JPG or WebP (ideally under 300 KB each) so they load quickly on mobile data. Cards crop to fit; tapping one shows the whole picture.

The photos included now are free to use without credit (CC0), from [rawpixel](https://www.rawpixel.com) and [StockSnap](https://stocksnap.io). Replace them with your own whenever you like.

### Language

The whole site is in Bangla, set in Noto Sans Bengali. Personal text is in `src/js/config.js`; section headings and form labels are in `index.html`. Text can be in any language.

### Music

With `music.src` empty, the site plays a soft music box generated in the browser. To use a song, put it in `public/audio/` and set `src: '/audio/our-song.mp3'`. Music never starts by itself; the visitor has to press the button.

### Link preview

`public/images/share.jpg` (1200 x 630) is the picture shown when the link is shared on WhatsApp or Messenger. The preview text is in the `<head>` of `index.html`.

## Connect Supabase to receive replies

**The reply form shows an error until this is done.** It takes a few minutes and works on the free plan.

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor > New query**, paste everything from `supabase/setup.sql`, and press **Run**.
3. Open **Connect** (or **Project Settings > API Keys**) and copy the **Project URL** and the **publishable** key. The older **anon** key works too.
4. Paste both into `supabase` in `src/js/config.js`.
5. Send yourself a test reply, then open **Table Editor > new_year_responses** in Supabase to read it.

The URL and publishable key are meant to be public. The table only lets visitors add a reply, never read one. A **secret** or **service_role** key is different: it opens everything, so never put it in this project. The site refuses to build if you do.

If sending fails, the visitor sees an error and keeps what they wrote. The reason is in the browser console: status 401 means a wrong key, and 404 means the SQL hasn't been run. Supabase pauses free projects that sit unused, so open your dashboard shortly before you share the link.

## Run it locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev      # development server, prints a local address
npm run build    # production files in dist/
npm run preview  # serve the production build
```

### Try it on your phone

```bash
npm run dev:phone
```

Open the `Network` address it prints on a phone connected to the same Wi-Fi. Anyone on that Wi-Fi can open it while the command is running.

### See the celebration early

Add one of these to the address, locally or on the live site:

- `?preview=midnight` starts 20 seconds before the new year
- `?preview=newyear` acts as if 2027 has already begun

Share the plain address, without these.

## Deploy to Netlify

1. Push this folder to a GitHub repository, with `package.json` at the top level.

   ```bash
   git init
   git add .
   git commit -m "New Year surprise"
   git branch -M main
   git remote add origin <your-repository-url>
   git push -u origin main
   ```

   If the repository will hold private photos or messages, make it private.

2. In Netlify, choose to add a new project from an existing repository and pick this one. The build settings come from `netlify.toml` (`npm run build`, publishing `dist`).

## Where things are

```
index.html            Page structure and the form
src/input.css         Tailwind theme and the few custom styles
src/js/
  config.js           Everything personal
  main.js             Starts everything
  content.js          Puts the config on the page
  countdown.js        Countdown and midnight
  animations.js       Opening, scroll effects, gift box, cursor
  sky.js              Stars and the "2027" constellation
  fireworks.js        Fireworks, confetti, hearts, sparkles
  audio.js            Music button and built-in music box
  gallery.js          Full-screen photo viewer
  form.js             Validation and sending
  navigation.js       Menu and back-to-top
  utils.js            Small shared helpers
supabase/setup.sql    Creates the replies table
public/               Images, audio and favicon, copied as they are
```

## Good to know

- The countdown targets midnight in Dhaka (UTC+6), wherever the visitor is.
- Visitors who ask their device for reduced motion get a calm version with everything still readable.
- The page is public to anyone who has the link.
