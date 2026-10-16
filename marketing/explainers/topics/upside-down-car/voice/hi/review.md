# Hindi review sheet: upside-down-car (short cut)

**Status: NOT APPROVED** (approval.json: approved false, for sha256 `27fd28e7d4b9761d`). No Hindi audio is synthesized for real or published until it is.

**What to check in every row:** the science says what the English says (no added or lost claim, attributions kept: "टेस्ला के मुताबिक / टेस्ला का दावा"); each glossary term is its approved form; the line reads naturally aloud; the word rules hold ("showed / demonstrated", never "launched"; "hop / hover", not "fly", except in quotes and in negations the English also has); numbers and units are spoken naturally (column "What the voice is given").

**To approve exactly this text:** `node tools/voice.mjs approve upside-down-car --lang hi --by "<your name>"` (from marketing/explainers). **To change a line:** edit `voice/hi/translation.json` (`text`, `spoken` or `back`), then `node tools/voice.mjs review upside-down-car --lang hi --cut short`; any edit resets the approval.

Translation engine: **file** (written into the topic by the session that made the cut; a native reviewer signs it off). Back-translations: the same session, translating the Hindi back into English word for word (not copied from the English source), so a reader without Hindi can see what the Hindi actually says. Voice: Sarvam bulbul:v3, speaker shubh, hi-IN, pace 1, temperature 0.6, 48000 Hz wav, one request per sentence, stored as Ogg Opus 64 kb/s. Labels, chips and quantities on screen stay English in v1.

## Title (the headline on screen; the payoff word in *asterisks* is set in colour)

| English | Hindi | Back-translation |
|---|---|---|
| How a car can hang *upside down* | कार *उल्टी* कैसे लटक सकती है | How can a car hang *upside down* |

Note: उल्टी agrees with कार (feminine). On its own उल्टी can also mean vomiting; here, before लटक सकती है, it reads only as 'upside down'. If you prefer, the invariant adverb उल्टा works too: कार *उल्टा* कैसे लटक सकती है.

## Captions, in the order they play

| # | Beat | English (on screen in the English cut) | Hindi (on screen, one sentence at a time, as the voice starts it) | Back-translation (Hindi to English, literal) | What the voice is given | Checks |
|---|---|---|---|---|---|---|
| 1 | `demo` | Tesla showed a prototype hanging upside down from a curved wall. No one was inside. | 1. टेस्ला ने एक प्रोटोटाइप दिखाया, जो एक घुमावदार दीवार से उल्टा लटका था।<br>2. अंदर कोई नहीं था। | Tesla showed a prototype, which was hanging upside down from a curved wall. There was no one inside. | 1. टेस्ला ने एक प्रोटोटाइप दिखाया, जो एक घुमावदार दीवार से उल्टा लटका था।<br>2. अंदर कोई नहीं था। | ok |
| 2 | `hop` | Then thrusters pushed it off, rolled it upright and set it down. | 1. फिर थ्रस्टरों ने उसे दीवार से धकेला, सीधा पलटा और नीचे उतार दिया। | Then the thrusters pushed it from the wall, turned it upright and brought it down. | 1. फिर थ्रस्टरों ने उसे दीवार से धकेला, सीधा पलटा और नीचे उतार दिया। | ok<br>Note: दीवार से (from the wall) says what the English 'off' leaves implied. |
| 3 | `wings` | Wings only push down at speed. Parked, they make nothing. | 1. विंग सिर्फ़ रफ़्तार में नीचे दबाते हैं।<br>2. कार खड़ी हो, तो वे कुछ नहीं दबाते। | Wings press down only at speed. If the car is standing still, they press nothing. | 1. विंग सिर्फ़ रफ़्तार में नीचे दबाते हैं।<br>2. कार खड़ी हो, तो वे कुछ नहीं दबाते। | ok |
| 4 | `fans` | Tesla says fans suck the air out from under the car. | 1. टेस्ला के मुताबिक, पंखे कार के नीचे से हवा बाहर खींच लेते हैं। | According to Tesla, fans pull the air out from under the car. | 1. टेस्ला के मुताबिक, पंखे कार के नीचे से हवा बाहर खींच लेते हैं। | ok |
| 5 | `small` | About 5% less pressure under the floor holds a 2-tonne car. | 1. फ़्लोर के नीचे करीब 5% कम दबाव 2 टन की कार को थामे रखता है। | About 5% less pressure under the floor keeps a 2-tonne car held. | 1. फ़्लोर के नीचे करीब पाँच प्रतिशत कम दबाव दो टन की कार को थामे रखता है। | ok<br>Note: फ़्लोर is the car's underbody floor (the loanword is used for cars); फ़र्श would read as the floor of a room. |
| 6 | `twog` | Tesla claims up to 2 g of suction. Upside down, that still leaves road-like grip. | 1. टेस्ला का दावा है कि सक्शन 2 g तक जाता है।<br>2. उल्टा होने पर भी, इससे सड़क जैसी पकड़ बची रहती है। | Tesla claims that the suction goes up to 2 g. Even when upside down, this leaves road-like grip. | 1. टेस्ला का दावा है कि सक्शन दो जी तक जाता है।<br>2. उल्टा होने पर भी, इससे सड़क जैसी पकड़ बची रहती है। | ok |
| 7 | `coldgas` | To hop, it fires cold-gas thrusters: squeezed gas, no flame. | 1. छलांग के लिए यह cold-gas थ्रस्टर चलाती है: दबाई हुई गैस, कोई लौ नहीं। | For the hop it runs cold-gas thrusters: compressed gas, no flame. | 1. छलांग के लिए यह कोल्ड गैस थ्रस्टर चलाती है: दबाई हुई गैस, कोई लौ नहीं। | ok<br>Note: चलाती है (runs, operates) for 'fires', to avoid दागती है, which is used for weapons. |
| 8 | `seconds` | At Tesla's quoted 80 kN, the gas runs out in seconds. Hops, not flights. | 1. टेस्ला के बताए 80 kN पर गैस कुछ ही सेकंड में ख़त्म हो जाती है।<br>2. ये छलांगें हैं, उड़ानें नहीं। | At the 80 kN that Tesla stated, the gas runs out within just a few seconds. These are hops, not flights. | 1. टेस्ला के बताए अस्सी किलोन्यूटन पर गैस कुछ ही सेकंड में ख़त्म हो जाती है।<br>2. ये छलांगें हैं, उड़ानें नहीं। | ok<br>Note: ये छलांगें हैं, उड़ानें नहीं (these are hops, not flights) reads more naturally aloud than the bare 'hops, not flights'. |
| 9 | `unknowns` | Tesla hasn't published weight, pressure or flight time. Every number is a claim. | 1. टेस्ला ने वज़न, दबाव या उड़ान का समय सार्वजनिक नहीं किया है।<br>2. हर आँकड़ा एक दावा है। | Tesla has not made public the weight, pressure or flight time. Every figure is a claim. | 1. टेस्ला ने वज़न, दबाव या उड़ान का समय सार्वजनिक नहीं किया है।<br>2. हर आँकड़ा एक दावा है। | ok<br>Note: सार्वजनिक नहीं किया (has not made public) rather than जारी नहीं किया, which back-translates as 'released'. |
| 10 | `notice` | Independent explainer. Not affiliated with Tesla. | 1. स्वतंत्र व्याख्या।<br>2. टेस्ला से संबद्ध नहीं। | Independent explanation. Not affiliated with Tesla. | 1. स्वतंत्र व्याख्या।<br>2. टेस्ला से संबद्ध नहीं। | ok<br>Note: व्याख्या (explanation). Alternative if you prefer the loanword: स्वतंत्र एक्सप्लेनर वीडियो। |

## Post copy (YouTube Shorts, Reels, TikTok, X, LinkedIn)

| Field | English | Hindi | Back-translation |
|---|---|---|---|
| hook | It hung upside down. Here's the physics. | कार उल्टी लटकी रही। समझिए इसके पीछे की फ़िज़िक्स। | The car stayed hanging upside down. Understand the physics behind it. |
| lines 1 | Tesla showed a prototype that hung upside down on a curved wall, then hopped on cold-gas thrusters. | टेस्ला ने एक प्रोटोटाइप दिखाया, जो घुमावदार दीवार पर उल्टा लटका और फिर cold-gas थ्रस्टरों के सहारे उछला। | Tesla showed a prototype, which hung upside down on a curved wall and then leapt with the help of cold-gas thrusters. |
| lines 2 | Fans thin the air under the floor; the air outside pins the car on. | पंखे फ़्लोर के नीचे की हवा पतली कर देते हैं; बाहर की हवा कार को दबाकर थामे रखती है। | Fans make the air under the floor thin; the air outside presses on the car and keeps holding it. |
| lines 3 | Squeezed gas pushes it off, but only for seconds. | दबाई हुई गैस इसे धकेलती है, पर बस कुछ सेकंड के लिए। | Compressed gas pushes it, but only for a few seconds. |

Every channel also carries: "Narration: AI voice (Sarvam Bulbul)".

## Glossary (`glossary.json`, Hindi)

| English | Hindi on screen | Spoken | Matched on (stems) | Note |
|---|---|---|---|---|
| Tesla | टेस्ला | टेस्ला | टेस्ला | the company, named only as reference and in attributions |
| showed / demonstrated | दिखाया | दिखाया | दिखा, प्रदर्शित | never launched or released (see never) |
| prototype | प्रोटोटाइप | प्रोटोटाइप | प्रोटोटाइप |  |
| curved wall | घुमावदार दीवार | घुमावदार दीवार | घुमावदार दीवार |  |
| upside down | उल्टा | उल्टा | उल्ट | agrees with its noun: उल्टा (the prototype), उल्टी (the car) |
| thrusters | थ्रस्टर | थ्रस्टर | थ्रस्टर |  |
| cold-gas | cold-gas | कोल्ड गैस | cold-gas | Latin on screen, a Hindi pronunciation for the voice |
| squeezed gas | दबाई हुई गैस | दबाई हुई गैस | दबाई हुई गैस |  |
| flame | लौ | लौ | लौ |  |
| hop | छलांग | छलांग | छलांग, उछल | our word for what it did; never 'fly' in our own voice |
| hover | हवा में ठहरना | हवा में ठहरना | ठहर, मँडरा |  |
| flight time | उड़ान का समय | उड़ान का समय | उड़ान का समय | Tesla's undisclosed figure, as in the English |
| flights | उड़ानें | उड़ानें | उड़ान | only in the negation 'hops, not flights', as in the English |
| wings | विंग | विंग | विंग | the aerodynamic wing (पंख would read as a bird's wing) |
| fans | पंखे | पंखे | पंखे, पंखों, पंखा | not the bare stem पंख, which means a wing or feather |
| suction | सक्शन | सक्शन | सक्शन, खींच | the loanword readers know; खींच (pull) for the verb 'suck out' |
| pressure | दबाव | दबाव | दबाव |  |
| floor | फ़्लोर | फ़्लोर | फ़्लोर, फ्लोर | the car's underbody floor; फ़र्श would read as a building's floor |
| grip | पकड़ | पकड़ | पकड़ |  |
| weight | वज़न | वज़न | वज़न, वजन |  |
| claim | दावा | दावा | दावा, दावे | keeps every number attributed |
| tonne | टन | टन | टन |  |
| g (acceleration) | g | जी | g |  |
| kN | kN | किलोन्यूटन | kN |  |
| % | % | प्रतिशत | % |  |
| km/h | km/h | किलोमीटर प्रति घंटा | km/h |  |
| m² | m² | वर्ग मीटर | m² |  |
| kg | kg | किलो | kg |  |
| COPV | COPV | सी-ओ-पी-वी | COPV | composite overwrapped pressure vessel: the carbon-wrapped tanks (long cut) |
| F1 | F1 | एफ़-वन | F1 |  |

## Machine checks

- every glossary term present (stem match), no romanised or untranslated Latin outside the glossary, every character in the Hindi font subset, 0 dotted circles after HarfBuzz shaping
