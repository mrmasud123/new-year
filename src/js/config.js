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

  // What the little waving character says after the opening.
  scrollHint: 'নিচে স্ক্রল করো',

  // Where replies are saved. In your Supabase project, open "Connect" (or
  // Project Settings > API Keys) and copy the Project URL and PUBLISHABLE key.
  // Both are safe to be public. Never put a secret or service_role key here.
  supabase: {
    url: 'https://nhipowugobdetcbbkqro.supabase.co', // e.g. 'https://abcdefgh.supabase.co'
    publishableKey: 'sb_publishable_XLJtyj9Nzp8UXjrJNKa8rw_i2iOuJGK', // e.g. 'sb_publishable_...'
  },

  countdown: {
    // Midnight, 1 January 2027 in Bangladesh (UTC+6).
    target: '2027-01-01T00:00:00+06:00',
    // Shown one after another once 2027 has begun.
    celebrationMessages: [
      'নতুন বছর এসে গেছে, আর তুমি আছো এর শুরুতেই।',
      'আলোগুলো মিলিয়ে যাওয়ার আগে একটা ইচ্ছে করে ফেলো।',
      'বছরটা তোমার জন্য কোমল হোক।',
    ],
  },

  // Put photos in public/images/ and point `image` at them, e.g. '/images/us.jpg'.
  // Add or remove entries freely; the layout adapts.
  // `alt` describes the picture for people who can't see it.
  memories: [
    {
      image: '/images/memory-1.jpg',
      alt: 'মেঘের ফাঁকে চাঁদ আর রাতের সমুদ্র',
      title: 'শান্ত মুহূর্তগুলো',
      caption: 'বিশেষ কিছুই ঘটেনি, তবু সব নিখুঁত ছিল।',
    },
    {
      image: '/images/memory-2.jpg',
      alt: 'রাতের আকাশে ভেসে ওঠা একটা ফানুস',
      title: 'উজ্জ্বল মুহূর্তগুলো',
      caption: 'যেগুলো পুরো সপ্তাহটাই আলো করে দেয়।',
    },
    {
      image: '/images/memory-3.jpg',
      alt: 'সন্ধ্যার শহর আর রাস্তায় গাড়ির আলোর রেখা',
      title: 'রাতজাগা মুহূর্তগুলো',
      caption: 'যখন সবার ঘুমিয়ে পড়ার কথা ছিল।',
    },
    {
      image: '/images/memory-4.jpg',
      alt: 'গাছের মাথার ওপর তারাভরা ছায়াপথ',
      title: 'স্থির মুহূর্তগুলো',
      caption: 'একটু দম নেওয়া, আর আকাশের দিকে তাকানো।',
    },
    {
      image: '/images/memory-5.jpg',
      alt: 'গোধূলির আলোয় জ্বলতে থাকা একটা ফুলঝুরি',
      title: 'ছোট্ট মুহূর্তগুলো',
      caption: 'সহজে চোখ এড়ায়, কিন্তু ভোলা যায় না।',
    },
    {
      image: '/images/memory-6.jpg',
      alt: 'কুয়াশাঢাকা পাহাড়ের ওপর সূর্য',
      title: 'সামনের মুহূর্তগুলো',
      caption: 'এখনো আসেনি। সবচেয়ে সুন্দর ব্যাপারটা সেখানেই।',
    },
  ],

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
