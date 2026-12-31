/**
 * ─────────────────────────────────────────────────────────────
 *  EVERYTHING PERSONAL LIVES IN THIS FILE.
 *  Edit the text between the quotes, save, and you're done.
 * ─────────────────────────────────────────────────────────────
 *
 *  Tip: wrap words in *asterisks* inside `message.paragraphs`
 *  to make them glow.
 */
export const config = {
  // Their name. Leave as '' and the site simply won't mention one.
  recipientName: '',

  // Your name, used to sign the letter. Leave as '' to skip it.
  senderName: '',

  // Shown under the stars during the opening reveal.
  greeting: 'এই পুরো আকাশটা তোমার জন্য',

  // What the little waving character says once the reply is sent.
  scrollHint: 'নিচে স্ক্রল করো',

  // Where replies are saved. In your Supabase project, open "Connect" (or
  // Project Settings > API Keys) and copy the Project URL and PUBLISHABLE key.
  // Both are safe to be public. Never put a secret or service_role key here.
  supabase: {
    url: 'https://nhipowugobdetcbbkqro.supabase.co', // e.g. 'https://abcdefgh.supabase.co'
    publishableKey: 'sb_publishable_XLJtyj9Nzp8UXjrJNKa8rw_i2iOuJGK', // e.g. 'sb_publishable_...'
  },

  // Typed out in 3D right after the opening, one line at a time.
  // Wrap words in *asterisks* to make them golden. Keep it under 30 words.
  story: {
    lines: [
      'রাত বারোটা পেরিয়ে গেছে...',
      'নতুন বছরের প্রথম মুহূর্তে',
      'আমার প্রথম ভাবনাটা *তুমি*।',
      'পুরো আকাশে হাজার তারা,',
      'তবু আমার চোখ শুধু *তোমাকেই* খোঁজে।',
      '*শুভ নতুন বছর* ❤️',
    ],
  },

  // Written in gold over the full-page photo, one line each. The font is for English letters.
  photoGreeting: ['Happy', 'New Year', '2027'],

  message: {
    paragraphs: [
      'রাত বারোটায় সবার মতো একটা মেসেজ পাঠিয়ে দিতে পারতাম। কিন্তু তোমার জন্য এমন কিছু দরকার ছিল, যেটা *খুলতে একটু সময় লাগে*।',
      '2027 কী নিয়ে আসবে, আমি জানি না। শুধু চাই, বছরটা *তোমার জন্য কোমল হোক*। সাধারণ দিনগুলোতেও ভালো খবর আসুক, আর ক্লান্ত দিনগুলোতে পাশে থাকুক ভালো মানুষেরা।',
      'আর কোনো দিন যদি মনটা ভারী হয়ে যায়, মনে রেখো, কেউ একজন একদিন বসে তোমার জন্য *গোটা একটা আকাশ* বানিয়েছিল।',
      'তাই এই শুভেচ্ছা তোমার জন্য, আর সেই সবকিছুর জন্য, যা *এখনো আসার পথে*।',
    ],
    signOff: 'শুভ নতুন বছর',
  },

  // Hidden inside the gift box.
  gift: {
    title: 'আসল উপহার এই বাক্সটা ছিল না',
    message:
      'আমি শুধু দেখতে চেয়েছিলাম, এক মিনিটের জন্য তোমার মুখে হাসি ফোটাতে পারি কি না। যদি পেরে থাকি, তাহলে আমার বছরটা এখনই দারুণ শুরু হয়ে গেছে।',
  },

  music: {
    // Leave as '' to use the built-in music box, which needs no file.
    // Or put a track in public/audio/ and use e.g. '/audio/our-song.mp3'.
    src: '',
    volume: 0.5, // 0 to 1
  },

  footer: 'ভালোবাসা দিয়ে বানানো, শুধু একজনের জন্য।',
};
