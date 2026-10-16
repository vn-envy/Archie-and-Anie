# Hindi review sheet: upside-down-car (short cut)

**Status: NOT APPROVED** (approval.json: approved false, for sha256 `fad3516a2e7197f3`). No Hindi audio is synthesized for real or published until it is.

**What to check in every row:** the science says what the English says (no added or lost claim, attributions kept: "टेस्ला के मुताबिक / टेस्ला का दावा"); each glossary term is its approved form; the line reads naturally aloud; the word rules hold ("showed / demonstrated", never "launched"; "hop / hover", not "fly", except in quotes and in negations the English also has); numbers and units are spoken naturally (column "What the voice is given").

**To approve exactly this text:** `node tools/voice.mjs approve upside-down-car --lang hi --by "<your name>"` (from marketing/explainers). **To change a line:** edit `voice/hi/translation.json` (`text`, `spoken` or `back`), then `node tools/voice.mjs review upside-down-car --lang hi --cut short`; any edit resets the approval.

**This draft:** 16 Oct 2026, second draft: every change asked for in the Hindi review (post disclaimer; line 9 without उड़ान का समय; 2 g explained; the never-word guard widened) and its language notes (lines 2, 3, 5, 6, 7, 8 with धक्के in one line, 9, 10, the post lines, register and nukta); the short cut's hook headline added. Then the English fact-check round (16 Oct): line 2 (it left the wall; the thrusters righted it), line 9 (only the hop's length is undisclosed; Tesla's numbers are claims), post line 3 and the pinned comment follow the new English. Line 1 says its facts in three short sentences, each on screen as it is said.

Translation engine: **file** (written into the topic by the session that made the cut; a native reviewer signs it off). Back-translations: the same session, translating the Hindi back into English word for word (not copied from the English source), so a reader without Hindi can see what the Hindi actually says. Voice: Sarvam bulbul:v3, speaker shubh, hi-IN, pace 0.9, temperature 0.6, 48000 Hz wav, one request per sentence, stored as Ogg Opus 64 kb/s. What the voice is given: the glossary's spoken forms, then the kit's pronunciation dictionary (`pronunciation.json`, Hindi) for anything the glossary leaves. Labels, chips and quantities on screen stay English in v1.

## Headlines on screen (the payoff word in *asterisks* is set in colour)

| Where | English | Hindi | Back-translation |
|---|---|---|---|
| the topic's title (title card, then the header for the whole cut) | How a car can hang *upside down* | कार *उल्टी* कैसे लटक सकती है | How can a car hang *upside down* |
| the short cut's own headline (its title card, before the title) | It hung upside down. Here's the *physics.* | कार उल्टी लटकी रही। ये रही इसकी *फ़िज़िक्स।* | The car stayed hanging upside down. Here is its *physics.* |

Note (title): उल्टी agrees with कार (feminine). On its own उल्टी can also mean vomiting; here, before लटक सकती है, it reads only as 'upside down'. If you prefer, the invariant adverb उल्टा works too: कार *उल्टा* कैसे लटक सकती है.

Note (short headline): The short cut's hook, on its title card for its reading time before the title fades into the header. कार (the car) in place of 'it': a headline has nothing before it to point back to. The payoff word फ़िज़िक्स is set in colour.

## Captions, in the order they play

| # | Beat | English (on screen in the English cut) | Hindi (on screen, one sentence at a time, as the voice starts it) | Back-translation (Hindi to English, literal) | What the voice is given | Checks |
|---|---|---|---|---|---|---|
| 1 | `demo` | Tesla showed a prototype hanging upside down from a curved wall. No one was inside. | 1. टेस्ला ने एक प्रोटोटाइप दिखाया।<br>2. यह एक घुमावदार दीवार से उल्टा लटका था।<br>3. अंदर कोई नहीं था। | Tesla showed a prototype. It was hanging upside down from a curved wall. There was no one inside. | 1. टेस्ला ने एक प्रोटोटाइप दिखाया।<br>2. यह एक घुमावदार दीवार से उल्टा लटका था।<br>3. अंदर कोई नहीं था। | ok<br>Note: Three sentences for the English two: each appears as the voice says it, and the second (उल्टा लटका था, it hung upside down) is said over the car hanging upside down. |
| 2 | `hop` | Then it left the wall; thrusters rolled it upright and set it down. | 1. फिर उसने दीवार छोड़ दी।<br>2. थ्रस्टरों ने उसे पलटकर सीधा किया और नीचे उतार दिया। | Then it left the wall. The thrusters turned it over upright and set it down. | 1. फिर उसने दीवार छोड़ दी।<br>2. थ्रस्टरों ने उसे पलटकर सीधा किया और नीचे उतार दिया। | ok<br>Note: The English fact-check: the sources say it left the wall upside down and the thrusters then righted it, not that they pushed it off. Two sentences for the English semicolon, so each part is said as it happens. पलटकर सीधा किया (turned it over, upright): पलटा on its own means 'overturned'. |
| 3 | `wings` | Wings only push down at speed. Parked, they make nothing. | 1. विंग तभी नीचे की ओर ज़ोर लगाते हैं, जब कार तेज़ चल रही हो।<br>2. कार खड़ी हो, तो ज़ोर बिल्कुल नहीं। | Wings push downward only when the car is moving fast. If the car is standing still, no push at all. | 1. विंग तभी नीचे की ओर ज़ोर लगाते हैं, जब कार तेज़ चल रही हो।<br>2. कार खड़ी हो, तो ज़ोर बिल्कुल नहीं। | ok<br>Note: ज़ोर (push, force) in place of दबाते (press): दब- stays for pressure only. |
| 4 | `fans` | Tesla says fans suck the air out from under the car. | 1. टेस्ला के मुताबिक, पंखे कार के नीचे से हवा बाहर खींच लेते हैं। | According to Tesla, fans pull the air out from under the car. | 1. टेस्ला के मुताबिक, पंखे कार के नीचे से हवा बाहर खींच लेते हैं। | ok |
| 5 | `small` | About 5% less pressure under the floor holds a 2-tonne car. | 1. हमारे हिसाब से, कार के नीचे हवा का दबाव बाहर से क़रीब 5% कम हो, तो 2 टन की कार थमी रह सकती है। | By our reckoning, if the air pressure under the car is about 5% lower than outside, a 2-tonne car can stay held. | 1. हमारे हिसाब से, कार के नीचे हवा का दबाव बाहर से क़रीब पाँच परसेंट कम हो, तो दो टन की कार थमी रह सकती है। | ok<br>Note: हमारे हिसाब से (by our reckoning) says aloud what the chips say on screen (HOW IT COULD WORK, 2 t ASSUMED, in English in v1): the 5% is our estimate and the mass is assumed; the English caption leaves that to the chips. बाहर से (than outside) says less than what. कार के नीचे in place of फ़्लोर, which in Hinglish mostly means a storey. |
| 6 | `twog` | Tesla claims up to 2 g of suction. Upside down, that still leaves road-like grip. | 1. टेस्ला का दावा: सक्शन 2 g तक, वज़न से दूना।<br>2. उल्टी कार में भी सड़क जितनी पकड़ बचती है। | Tesla's claim: suction up to 2 g, twice the weight. Even in an upside-down car, as much grip as on a road remains. | 1. टेस्ला का दावा: सक्शन दो जी-फ़ोर्स तक, वज़न से दूना।<br>2. उल्टी कार में भी सड़क जितनी पकड़ बचती है। | ok<br>Note: One line per sentence: since the English fact-check this beat has a second, longer chip (TESLA SAYS + HOW IT COULD WORK) right under the caption plate, and a third line would cover it (QA fails the overlap). वज़न से दूना (double the weight; दूना is the short word for twice, so the line fits) still says what 2 g means, so the next sentence follows; it adds no claim (the long cut's English caption says 'suction of twice the car's weight'). Spoken दो जी-फ़ोर्स: a bare जी sounds like the honorific or like 2G. उल्टी agrees with कार; बचती है (remains) for 'still leaves'. |
| 7 | `coldgas` | To hop, it fires cold-gas thrusters: squeezed gas, no flame. | 1. छलांग के लिए कार कोल्ड-गैस थ्रस्टर चलाती है: कंप्रेस्ड गैस, कोई आग नहीं। | For the hop, the car runs cold-gas thrusters: compressed gas, no fire. | 1. छलांग के लिए कार कोल्ड गैस थ्रस्टर चलाती है: कंप्रेस्ड गैस, कोई आग नहीं। | ok<br>Note: कार (the car) says who: a feminine यह right after पकड़ could be read as the grip. चलाती है (runs, operates) for 'fires', to avoid दागती है, which is used for weapons. कंप्रेस्ड (as in CNG) for 'squeezed'; आग (fire) for 'flame', since लौ is a lamp's flame. |
| 8 | `seconds` | At Tesla's quoted 80 kN, the gas runs out in seconds. Hops, not flights. | 1. टेस्ला के 80 kN धक्के पर, गैस सेकंडों में ख़त्म।<br>2. ये छलांगें हैं, उड़ानें नहीं। | At Tesla's 80 kN push, the gas is used up within seconds. These are hops, not flights. | 1. टेस्ला के अस्सी किलोन्यूटन धक्के पर, गैस सेकंडों में ख़त्म।<br>2. ये छलांगें हैं, उड़ानें नहीं। | ok<br>Note: धक्के (push) says what the 80 kN is, as the review asked: the short has no thrust label, so a listener would not know otherwise. टेस्ला के (Tesla's) keeps the figure Tesla's; the review's टेस्ला के बताए 80 kN के धक्के पर (at the 80 kN push Tesla stated) made the first sentence two lines, and this plate, right above the HOW IT COULD WORK chip, has room for two lines only (QA fails the overlap). The comma gives the pause before गैस. सेकंडों में ख़त्म (used up within seconds), the Shorts register. ये छलांगें हैं, उड़ानें नहीं (these are hops, not flights): the only उड़ान in our voice, in the negation the English has. |
| 9 | `unknowns` | Tesla hasn't said how long a hop lasts. Tesla's numbers are claims. | 1. टेस्ला ने यह नहीं बताया है कि एक छलांग कितनी देर की होती है।<br>2. टेस्ला के आँकड़े दावे हैं। | Tesla has not told this: how long one hop lasts. Tesla's figures are claims. | 1. टेस्ला ने यह नहीं बताया है कि एक छलांग कितनी देर की होती है।<br>2. टेस्ला के आँकड़े दावे हैं। | ok<br>Note: The English fact-check: the car's weight (a 1,700 kg target) and the tank pressure (up to 10,000 psi) are now REPORTED on screen, so only the hop's length is undisclosed. एक छलांग कितनी देर की होती है (how long one hop lasts): no उड़ान, which is not our word for what it did. नहीं बताया (has not told), the Shorts register. टेस्ला के आँकड़े दावे हैं (Tesla's figures are claims): the English now says Tesla's numbers, not every number, so our own estimates are no longer called claims. |
| 10 | `notice` | Independent explainer. Not affiliated with Tesla. | 1. यह एक स्वतंत्र एक्सप्लेनर है।<br>2. टेस्ला से इसका कोई संबंध नहीं। | This is an independent explainer. It has no connection with Tesla. | 1. यह एक स्वतंत्र एक्सप्लेनर है।<br>2. टेस्ला से इसका कोई संबंध नहीं। | ok<br>Note: एक्सप्लेनर, the word the channel uses, for व्याख्या (an interpretation or commentary); कोई संबंध नहीं (no connection) for the legal संबद्ध नहीं. |

## Post copy (YouTube Shorts, Reels, TikTok, X, LinkedIn)

| Field | English | Hindi | Back-translation |
|---|---|---|---|
| hook | It hung upside down. Here's the physics. | कार उल्टी लटकी रही। ये रही इसकी फ़िज़िक्स। | The car stayed hanging upside down. Here is its physics. |
| lines 1 | Tesla showed a prototype that hung upside down on a curved wall, then hopped on cold-gas thrusters. | टेस्ला ने एक प्रोटोटाइप दिखाया, जो घुमावदार दीवार पर उल्टा लटका और फिर कोल्ड-गैस थ्रस्टरों के सहारे उछला। | Tesla showed a prototype, which hung upside down on a curved wall and then leapt with the help of cold-gas thrusters. |
| lines 2 | Fans thin the air under the floor; the air outside pins the car on. | पंखे कार के नीचे की हवा पतली कर देते हैं; बाहर की हवा का दबाव कार को थामे रखता है। | The fans make the air under the car thin; the pressure of the air outside keeps holding the car. |
| lines 3 | Squeezed gas lets it hop, but only for seconds. | कंप्रेस्ड गैस से कार छलांग लगा पाती है, पर बस कुछ सेकंड के लिए। | With compressed gas the car can hop, but only for a few seconds. |
| disclaimer | Independent explainer by Archie & Anie. Not affiliated with, sponsored or endorsed by Tesla, Inc. Illustrations are simplified and not to scale. | Archie & Anie का स्वतंत्र एक्सप्लेनर। इसका Tesla, Inc. से कोई संबंध नहीं है, न ही Tesla ने इसे प्रायोजित या समर्थित किया है। चित्र सरल किए गए हैं और स्केल के अनुसार नहीं हैं। | An independent explainer by Archie & Anie. It has no connection with Tesla, Inc., nor has Tesla sponsored or endorsed it. The pictures are simplified and are not to scale. |
| disclaimerShort | Independent explainer. Not affiliated with Tesla, Inc. | स्वतंत्र एक्सप्लेनर। Tesla, Inc. से कोई संबंध नहीं। | Independent explainer. No connection with Tesla, Inc. |
| pinned | Independent explainer by Archie & Anie. Not affiliated with, sponsored or endorsed by Tesla, Inc. Illustrations are simplified and not to scale. Every figure about the car is labelled on screen: Tesla says, reported, how it could work (our estimate), assumed or not disclosed. Sources are in the description. | Archie & Anie का स्वतंत्र एक्सप्लेनर। इसका Tesla, Inc. से कोई संबंध नहीं है, न ही Tesla ने इसे प्रायोजित या समर्थित किया है। चित्र सरल किए गए हैं और स्केल के अनुसार नहीं हैं। स्क्रीन पर कार के हर आँकड़े पर लेबल है (अंग्रेज़ी में): टेस्ला का कहना, रिपोर्ट, यह कैसे काम कर सकता है (हमारा अनुमान), माना गया या नहीं बताया गया। स्रोत डिस्क्रिप्शन में हैं। | An independent explainer by Archie & Anie. It has no connection with Tesla, Inc., nor has Tesla sponsored or endorsed it. The pictures are simplified and are not to scale. On screen every figure about the car has a label (in English): Tesla says, reported, how it could work (our estimate), assumed or not disclosed. The sources are in the description. |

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
| cold-gas | कोल्ड-गैस | कोल्ड गैस | कोल्ड-गैस, कोल्ड गैस | in Devanagari, like थ्रस्टर, सक्शन and प्रोटोटाइप (Latin cold-gas in Devanagari text read as a foreign word); the voice reads कोल्ड गैस |
| squeezed gas | कंप्रेस्ड गैस | कंप्रेस्ड गैस | कंप्रेस्ड गैस | the loanword Indian viewers know from CNG; दबाई हुई गैस read as 'pressed-down gas', and दब- stays for pressure (दबाव) only |
| flame | आग | आग | आग, लौ | आग (fire): लौ reads as a lamp's or a candle's flame |
| hop | छलांग | छलांग | छलांग, उछल | our word for what it did; never 'fly' in our own voice |
| hover | हवा में ठहरना | हवा में ठहरना | हवा में ठहर, हवा में टिक | मँडरा is not used: it means circling or lurking (a vulture) |
| flight time | हवा में टिकने का समय | हवा में टिकने का समय | हवा में टिक | the time it stays in the air, Tesla's undisclosed figure: उड़ान का समय reads as an airline's flight schedule, and उड़ान is not our word |
| flights | उड़ानें | उड़ानें | उड़ान | only in the negation 'hops, not flights', as in the English |
| wings | विंग | विंग | विंग | the aerodynamic wing (पंख would read as a bird's wing) |
| fans | पंखे | पंखे | पंखे, पंखों, पंखा | not the bare stem पंख, which means a wing or feather |
| suction | सक्शन | सक्शन | सक्शन, हवा बाहर खींच, हवा खींच | the loanword readers know; for the verb 'suck out', हवा (बाहर) खींच: pulling the AIR out, not any pull |
| pressure | दबाव | दबाव | दबाव |  |
| floor | कार के नीचे | कार के नीचे | कार के नीचे, फ़्लोर | 'under the floor' is said कार के नीचे (under the car): in Hinglish फ़्लोर mostly means a storey (ग्राउंड फ़्लोर), and फ़र्श a room's floor |
| grip | पकड़ | पकड़ | पकड़ |  |
| weight | वज़न | वज़न | वज़न, वजन |  |
| claim | दावा | दावा | दावा, दावे | keeps every number attributed |
| tonne | टन | टन | टन |  |
| g (acceleration) | g | जी-फ़ोर्स | g | on screen 2 g, spoken दो जी-फ़ोर्स: a bare जी sounds like the honorific or like 2G (the mobile network); the caption says what it means (कार के वज़न का दोगुना) |
| kN | kN | किलोन्यूटन | kN |  |
| % | % | परसेंट | % | परसेंट, the Shorts register (प्रतिशत is the written one) |
| km/h | km/h | किलोमीटर प्रति घंटा | km/h |  |
| m² | m² | वर्ग मीटर | m² |  |
| kg | kg | किलो | kg |  |
| COPV | COPV | सी-ओ-पी-वी | COPV | composite overwrapped pressure vessel: the carbon-wrapped tanks (long cut) |
| F1 | F1 | एफ़-वन | F1 |  |

## Never-words (`glossary.json` never, Hindi; matched loosely: with or without the nukta, chandrabindu or anusvara)

| English | Why | Caught (word starts) | Caught (whole words) | Allowed only in |
|---|---|---|---|---|
| launched / released | Tesla showed a prototype; nothing was launched or released | लॉन्च, लांच, रिलीज़, जारी किय, जारी की, जारी कर, बाज़ार में उतार, मार्केट में उतार, पेश किय, पेश की, पेश कर |  | - |
| fly (in our own words) | 'fly' only inside a quote attributed to Tesla; our words are hop and hover | उड़ान, उड़ गई, उड़ गया, फ़्लाइंग, फ़्लाई, फ़्लाइट | उड़, उड़ा, उड़ी, उड़े, उड़ता, उड़ती, उड़ते, उड़ना, उड़ने, उड़कर, उड़ सकती, उड़ सकता | उड़ानें नहीं |
| sticks to walls | suction and the air outside hold it; nothing sticks (topic.json post.never: 'sticks to WALLS') | चिपक |  | - |

## Machine checks

- every glossary term present (stem match), no romanised or untranslated Latin outside the glossary, every character in the Hindi font subset, 0 dotted circles after HarfBuzz shaping, no never-word (glossary.json never) in the captions, the headlines or the post copy. The never-word guard matches the spellings listed in glossary.json, not every way to say a word: read each row for the word rules too.
