/* Undertow, Chapter 1 "Slack Water": characters, beats, questions and leads.
   SPOILERS below. Answers are stored as hashes (see UT.hash in index.html), not as text.
   Beat fields: id, need (flags that must all be set), not (flags that cancel it), delay (game hours
   after the needs are met) or at(S) (an absolute game time), run(api). Everything here is original. */
(function () {
  const H = 3600e3;

  const PEOPLE = {
    mara:    { name: "Mara", full: "Mara Quill", color: "#3ec6b4", chan: "sms", role: "Missing hydro-acoustician. Texts from numbers that change." },
    juno:    { name: "Juno", full: "Juno", color: "#d78bf0", chan: "sms", num: "555-0163", role: "Says Mara contacted her too." },
    dex:     { name: "Dex Okafor", full: "Dex Okafor", color: "#f4b942", chan: "mail", mail: "dex@hpledger.news", num: "555-0190", role: "Reporter, Harrow Point Ledger." },
    varga:   { name: "Ellis Varga", full: "Ellis Varga", color: "#9fb6d8", chan: "mail", mail: "e.varga@saltmere-energy.com", role: "Community Relations, Saltmere Energy." },
    ruth:    { name: "Ruth Ilsley", full: "Ruth Ilsley", color: "#e98b5d", chan: "call", num: "555-0146", role: "Harbourmaster, Harrow Point." },
    warden:  { name: "WARDEN", full: "WARDEN", color: "#ef5b5b", chan: "sms", role: "Saltmere security notices." },
    fake:    { name: "555-0177", full: "Unknown number", color: "#8c9bb8", chan: "sms", num: "555-0177", role: "" },
    tidemark:{ name: "Tidemark Archive", full: "Tidemark Archive", color: "#7fa7ff", chan: "mail", mail: "captures@tidemark.org", role: "" },
    unknown: { name: "Unknown caller", full: "Unknown caller", color: "#8c9bb8", chan: "call", role: "" },
    brandt:  { name: "Ilse Brandt", full: "Ilse Brandt", color: "#c9d3e6", chan: "none", role: "Station 9 systems engineer. Drowned 2023, says Saltmere." }
  };

  // Numbers the keypad knows (anything else: not in service)
  const NUMBERS = {
    "5550146": "ruth", "5550163": "juno", "5550190": "dex", "5550100": "saltmere", "5550177": "fake", "5550111": "ledger"
  };

  // ---------- Questions (asks) ----------
  // ans: hashes of the whole normalized reply; words: hashes of any single word in it; test(text, api): plain check.
  const ASKS = {
    car: { who: "mara", ans: ["883137cc", "5d112c50", "f4ab2dc0", "44083363", "89336c97", "6931fafa"], words: ["883137cc", "f4ab2dc0"],
      right(api) {
        api.flag("carDone"); api.trust("mara", 1);
        api.clue("The car at Pier 6 is a Saltmere Energy fleet car. Ticketed twice the night Mara vanished. Officer's note: driver E. VARGA.");
        api.person("varga");
        api.sms("mara", "Varga. Ellis Varga, the man who smiles for Saltmere in the paper, parks at Pier 6 at two in the morning the night I disappear. Good. You're useful.", { tide: true, delay: 2 });
      },
      near: [[/bkr\W*471/i, "Not 471. Whoever told you that didn't look closely. Zoom in on it yourself."], [/bkr\W*417/i, "That's the plate. Now whose car is it? The town keeps records of these things."]],
      wrong: ["That's not what I asked. Who owns the car?", "Look closer. The plate, then the town's own records.", "You can do better than that."] },

    water: { who: "mara", words: ["4f65a1f2"],
      right(api) {
        api.flag("waterDone"); api.trust("mara", 1);
        api.clue("Recording 0412, sped up eight times, is Morse: NINE AWAKE. Station 9 is supposed to be empty.");
        api.sms("mara", "Nine is awake. Station 9. Saltmere says nobody has set foot on it since 2023. Something out there taps out its name every forty-one minutes.", { tide: true, delay: 2 });
      },
      near: [[/\bnine\b|\b9\b/i, "Nine is half of it. What comes after nine?"]],
      wrong: ["No. Listen again. It's too slow to hear at normal speed.", "It's not noise. It's dots and dashes, very slow ones.", "Speed it up. Then write down what you hear."] },

    drop: { who: "mara", until: "dropDone", words: ["f2b793c1", "c8fd8136", "d9c1b85c"],
      right(api) {
        api.sms("mara", "Then ask her. Ruth Ilsley at the harbour office. She won't pick up for a stranger. Leave her a message and say the word.", { tide: true, delay: 2 });
      },
      wrong: ["The ad. Count the words. Every pair of numbers is a place in something you've already read.", "Paragraph, then word. In Dex's article."] },

    wxA: { who: "mara", until: "wxA", ans: ["cd816301", "4b4606c9"],
      right(api) {
        api.flag("wxA");
        api.sms("mara", "Four point two. Soup. Not tonight. Watch it again after midnight tomorrow.", { tide: true, delay: 2 });
      },
      wrong: ["That isn't what it read at midnight. Check the buoy's log.", "Midnight. Not now, not one o'clock. Visibility, in kilometres."] },

    wxB: { who: "mara", until: "wxB", ans: ["7e58c8b2", "44d45a42"],
      right(api) {
        api.flag("wxB"); api.flag("crossed");
        api.clue("Mara crossed to Skerrow Rock on the first clear midnight (Buoy 46: 12.6 km).");
        api.sms("mara", "Twelve point six. Clear. I'm going.", { tide: true, delay: 2 });
        api.sms("mara", "Next time you hear from me it won't be a text. Keep the three digits to yourself.", { tide: true, delay: 6 });
      },
      wrong: ["That's not tonight's midnight reading.", "Midnight, tonight. Buoy 46."] },

    // the field card (geo.js): something real near the player; geoCheck compares against what OpenStreetMap records
    geo: { who: "mara", until: "crossed", quiet: true, test: (t, api) => api.geoCheck(t),
      right(api) {
        api.flag("geoDone"); api.trust("mara", 1);
        const g = api.S.geo || {}, real = g.src === "osm";
        if (real) {
          api.flag("fieldwork");
          api.clue("Field card: you went to " + g.t.name + " and read it for Mara. She trusts you more for it.");
          api.sms("mara", "So you're real. You went out and looked. The people at Saltmere's desks never leave the building.", { tide: true, delay: 2 });
        } else {
          api.clue("Field card: the keepers' memorial on Harbour Green says Skerrow Rock light was kept from 1871 to 1971.");
          api.sms("mara", "1971. The year they put the light out. You read it properly. That will do.", { tide: true, delay: 2 });
        }
      },
      wrong: ["That isn't what's on it. Go and stand in front of it, and look properly.", "Read it again. Slowly, the way you'd read a gravestone.", "No. If you can't get there, say so, and I'll give you something closer to me."] },

    brandt: { who: "dex", words: ["921f983c"], ans: ["9d30aa11", "4b6329c9"],
      right(api) {
        api.flag("brandtDone"); api.trust("dex", 1); api.person("brandt");
        api.clue("Ilse Brandt, Station 9 systems engineer, drowned in 2023 according to Saltmere. Body never recovered.");
        api.mail("dex", "Re: Station 9 crew", "Ilse Brandt. I knew that name.\n\nWe ran her obituary in 2023: [hpledger.news/2023/brandt](hpledger.news/2023/brandt). Swept off the Station 9 landing in a February storm. They never found her.\n\nSo why would Mara care about a woman who's been dead three years?\n\nDex", { delay: 4 });
      },
      wrong: ["That's not a name I can find on anything Saltmere ever published. Look at their old pages, not the new ones.\n\nDex"] },

    bait: { who: "dex", test: (t, api) => !!api.placeIn(t) && api.placeIn(t) === api.S.bait,
      right(api) {
        api.flag("baitDone"); api.trust("dex", 1);
        api.clue("Varga acts on tips about Mara: his fleet car went where you told him within a day.");
        api.mail("dex", "Re: Varga", "There it is. You named a place and within a day his car was ticketed there.\n\nSo he acts on tips, fast. Which means he gets tips. Varga emailed you before you'd told anyone but me and Mara. Who else have you been talking to?\n\nDex", { delay: 3 });
        api.ask("junoName");
      },
      wrong: ["That's not what the parking records say. Look up his plate again.\n\nDex"] },

    junoName: { who: "dex", test: t => /juno/i.test(t),
      right(api) {
        api.mail("dex", "Re: Juno", "Juno. Who says Mara contacted her too. Who has been asking you what you've found.\n\nI don't know a Juno. Find out who she is. Call the number. Check Saltmere's own pages. Then tell me who she works for.\n\nDex", { delay: 3 });
        api.ask("junoWho");
      },
      wrong: ["Somebody besides me. Somebody who texts you.\n\nDex"] },

    junoWho: { who: "dex", words: ["883137cc", "48538eca", "de526071"], ans: ["05586f53"],
      right(api) {
        api.flag("junoExposed"); api.trust("dex", 2);
        api.clue("Juno's number, 555-0163, is Saltmere's WARDEN desk: security operations.");
        api.mail("dex", "Re: Juno", "The WARDEN desk. Saltmere's security operation has been texting you as a fellow victim, and passing what you said to Varga.\n\nThat's a story. I'm writing it. Don't tell Juno anything else.\n\nDex", { delay: 3 });
      },
      near: [[/saltmere|varga/i, "Saltmere, sure. But which part of Saltmere? Who answers when you call that number?\n\nDex"]],
      wrong: ["That's not enough for me to print. Who answers when you call that number?\n\nDex"] }
  };

  // ---------- Beats ----------
  const BEATS = [
    { id: "m1", need: ["start"], delay: 0.01, run(api) {
      api.sms("mara", "You opened the file. That makes you the one I'm talking to now.", { tide: true, num: "555-0128" });
      api.sms("mara", "Don't call this number. It won't be mine tomorrow.", { tide: true, num: "555-0128", delay: 3 });
      api.sms("mara", "Look at this photo. Tell me who owns that car.", { tide: true, num: "555-0128", delay: 6, att: [{ t: "photo", id: "lot" }] });
      api.ask("car"); api.person("mara");
    } },
    { id: "j1", need: ["start"], delay: 0.6, run(api) {
      api.sms("juno", "hi. weird question. did someone called Mara just send you a photo of a car?", { choices: [{ id: "j1yes", label: "Yes. Who are you?" }, { id: "j1no", label: "Wrong number." }] });
      api.person("juno");
    } },
    { id: "j2", need: ["j1said"], delay: 0.4, run(api) {
      api.sms("juno", "she sent me the same one. i zoomed right in, the plate looks like BKR 471. i tried the town parking site with it and got nothing. maybe she's messing with us", { delay: 2 });
    } },
    { id: "m2", need: ["carDone"], delay: 1.5, run(api) {
      api.sms("mara", "Now a rule, and it matters more than anything else I tell you.", { tide: true, num: "555-0131" });
      api.sms("mara", "Every message that's really from me ends with the tide, as it is when I send it. Rising, falling, high slack, low slack. The harbour office posts it: harbour.harrowpoint.town", { tide: true, num: "555-0131", delay: 4, att: [{ t: "link", url: "harbour.harrowpoint.town" }] });
      api.sms("mara", "If a message says it's me and the tide is wrong, it isn't me. Whatever it asks for, don't.", { tide: true, num: "555-0131", delay: 8 });
      api.clue("Mara's rule: every real message from her ends with the tide at the moment she sent it. Check it on the harbour site.");
    } },
    { id: "m3", need: ["carDone"], delay: 2.2, run(api) {
      api.sms("mara", "My notes are on quillnotes.net. The post about the recording is locked. If you've been paying attention you can open it.", { tide: true, num: "555-0131", att: [{ t: "link", url: "quillnotes.net" }] });
      api.sms("mara", "Then tell me what the water says.", { tide: true, num: "555-0131", delay: 3 });
      api.ask("water"); api.flag("blogKnown");
    } },
    { id: "dex1", need: ["carDone"], delay: 5, run(api) {
      api.mail("dex", "You looked up BKR 417", "I'll be straight with you, because I'd rather you were straight with me.\n\nI cover Harrow Point for the Ledger. When Mara Quill went missing I set an alert on the town's parking lookup for one plate, the Saltmere car that was at Pier 6 that night. Last night somebody looked it up. That was you.\n\nWho are you, and why are you looking at Ellis Varga's car?\n\nDex Okafor\nHarrow Point Ledger", { choices: [{ id: "dexTell", label: "Tell him Mara contacted you" }, { id: "dexNo", label: "Tell him nothing" }] });
      api.person("dex");
    } },
    { id: "varga1", need: ["carDone"], delay: 9, run(api) {
      api.mail("varga", "Mara Quill: we want to help", "Dear " + api.name + ",\n\nForgive the unexpected note. I'm Ellis Varga, Community Relations at Saltmere Energy.\n\nLike everyone in Harrow Point, we are deeply worried about Mara Quill. We have reason to believe she may have reached out to members of the public, possibly including you. Mara has been under a great deal of strain, and we fear for her safety.\n\nSaltmere is offering $5,000 for any information that helps us bring her home safely. Anything at all: a message, a place, a time. Simply reply to this email.\n\nWith warm regards,\nEllis Varga\nCommunity Relations, Saltmere Energy", { reply: true });
      api.person("varga");
    } },
    { id: "m4", need: ["varga1"], not: ["mVarga"], delay: 1, run(api) {
      api.sms("mara", "Varga wrote to you. Don't ask me how I know, I know because he's written to everyone I ever spoke to. How did he know about YOU?", { tide: true, num: "555-0134" });
      api.flag("mVarga");
    } },
    { id: "j3", need: ["postOpen"], delay: 1.5, run(api) {
      api.sms("juno", "did you get into her blog?? i'm stuck on the password. what's in the recording", { choices: [{ id: "j3tell", label: "Tell Juno what you found" }, { id: "j3no", label: "\"Not yet.\"" }] });
    } },
    { id: "m5", need: ["waterDone"], delay: 0.4, run(api) {
      const at = api.now() + 72 * H; api.S.dropAt = at;
      api.sms("mara", "I'll leave you something in the Ledger classifieds. They print every three days. The next edition is " + api.dayName(at) + ".", { tide: true, num: "555-0136" });
      api.sms("mara", "Don't come looking for me before then.", { tide: true, num: "555-0136", delay: 3 });
      api.flag("dropSet");
      api.clue("Mara's dead drop: the Ledger classifieds, next edition " + api.dayName(at) + ".");
    } },
    { id: "geo", need: ["dropSet"], not: ["crossed"], delay: 2, run(api) {
      api.sms("mara", "Three days is a long time to trust a stranger. I need to know you're a real person and not someone at a Saltmere desk.", { tide: true, num: "555-0136" });
      api.sms("mara", "Go and stand in front of something old near you, something that's been there longer than either of us. Tell me what's on it.", { tide: true, num: "555-0136", delay: 4, att: [{ t: "geo" }] });
      api.ask("geo"); api.flag("geoAsked");
    } },
    { id: "down", need: ["waterDone"], delay: 10, run(api) {
      api.flag("blogDown");
      api.sms("mara", "They took quillnotes down. A legal notice, filed at four in the morning. Everything I wrote about Station 9's crew went with it.", { tide: true, num: "555-0139" });
      api.sms("mara", "But the internet remembers. Look at Saltmere's Station 9 page as it is, then as it used to be.", { tide: true, num: "555-0139", delay: 4 });
      api.clue("quillnotes.net was taken down. Compare Saltmere's Station 9 page with older copies of it.");
    } },
    { id: "dex2", need: ["blogDown", "dexMet"], delay: 6, run(api) {
      api.mail("dex", "Station 9 crew", "Mara's blog is gone. A reader screenshotted one line before it went: \"I keep coming back to the crew list. One of them never left.\"\n\nSaltmere says nobody has worked on Station 9 since 2023. Who on that crew never left? Send me a name.\n\nDex", { reply: true });
      api.ask("brandt");
    } },
    { id: "drop", at: S => S.dropAt || null, need: ["dropSet"], run(api) { api.flag("dropLive"); } },
    { id: "dropNudge", need: ["dropLive"], not: ["dropDone"], delay: 8, run(api) {
      api.sms("mara", "Today's paper. Page of small ads. I don't write twice.", { tide: true, num: "555-0141" });
      api.ask("drop");
    } },
    { id: "ruthCall", need: ["dropDone"], delay: 1, run(api) {
      api.call("ruth", [
        ["t", "Harbour office, Ruth Ilsley. You left a message about the keepers' log."],
        ["t", "Not many people alive who know there was one."],
        ["t", "Skerrow Rock light was manned till seventy-one. The keepers rowed over from the point only on a clear midnight. Over ten kilometres' visibility on the buoy, or they stayed home. Old rule. Some of us still keep it."],
        ["t", "Whoever's asking, you tell them: Buoy 46 doesn't lie. But it only remembers twelve hours."],
        ["t", "And don't call me again."]
      ], { vm: "Ruth Ilsley, harbour office. You left a message about the keepers' log. Skerrow Rock light: the keepers only rowed over on a clear midnight, over ten kilometres on the buoy. Buoy 46 doesn't lie, but it only remembers twelve hours. Don't call me again." });
      api.person("ruth"); api.flag("ruthCalled");
      api.clue("Ruth: the Skerrow Rock keepers only crossed on a clear midnight, over 10 km visibility on Buoy 46. The buoy only shows the last twelve hours.");
    } },
    { id: "m6", need: ["ruthCalled"], delay: 0.6, run(api) {
      api.sms("mara", "Ruth told you. Good. Then I cross to Skerrow Rock on the first clear midnight, and from the rock to Station 9.", { tide: true, num: "555-0144" });
      api.sms("mara", "If this goes wrong: Station 9's door takes six digits. Here are three. 4 1 8. The rest will come from someone who can't text.", { tide: true, num: "555-0144", delay: 5 });
      if ((api.S.trust.mara || 0) >= 2) api.sms("mara", "And because you've been straight with me: I will never ask you for those digits. Not me, and not anyone who says they speak for me.", { tide: true, num: "555-0144", delay: 7 });
      else api.sms("mara", "I shouldn't be telling you even that much. Someone heard about the recording, and it wasn't from me.", { tide: true, num: "555-0144", delay: 7 });
      api.sms("mara", "I can't load the buoy page from where I am. You watch it. After midnight, tell me the visibility at midnight.", { tide: true, num: "555-0144", delay: 9 });
      const a = api.nextMidnight(api.now() + 1.5 * H); api.S.wx = { a, b: a + 24 * H };
      api.flag("digits"); api.clue("Station 9's door code starts 4 1 8. Mara says the rest will come from someone who can't text.");
    } },
    { id: "wxAsk", at: S => S.wx ? S.wx.a + 0.25 * H : null, need: ["digits"], run(api) {
      api.sms("mara", "Midnight's gone. Buoy 46. What was the visibility?", { tide: true, num: "555-0144" });
      api.ask("wxA");
    } },
    { id: "wxRuthA", at: S => S.wx ? S.wx.a + 13 * H : null, need: ["digits"], not: ["wxA"], run(api) {
      api.call("ruth", [["t", "It's Ruth. Somebody's sat out on the point all night with a lamp. If it's your friend, tell her the buoy read four point two at midnight and she's a fool."]], { noAnswer: true });
      api.sms("mara", "You didn't answer, so I asked the fog myself. Soup. Not last night. Watch it after midnight tonight, and this time tell me.", { tide: true, num: "555-0147", delay: 8 });
      api.flag("wxA");
    } },
    { id: "fake", need: ["wxA"], delay: 3, run(api) {
      api.sms("fake", "New phone, the old one's in the sea. Change of plan: Juno has a boat and can get me in tonight. Send her the three digits I gave you, she needs them for the door. Quickly.", { tide: "fake", sign: "M." });
      api.flag("fakeSent");
    } },
    { id: "j4", need: ["digits"], delay: 5, run(api) {
      api.sms("juno", "ok so mara got in touch again. she says she gave you part of a door code and wants me to hold the other part so nobody can get both. what are your 3 numbers?", { choices: [{ id: "j4send", label: "Send Juno 4 1 8" }, { id: "j4no", label: "\"No.\"" }] });
    } },
    { id: "wxAskB", at: S => S.wx ? S.wx.b + 0.25 * H : null, need: ["wxA"], run(api) {
      api.sms("mara", "Midnight again. Tell me.", { tide: true, num: "555-0148" });
      api.ask("wxB");
    } },
    { id: "wxRuthB", at: S => S.wx ? S.wx.b + 13 * H : null, need: ["wxA"], not: ["wxB"], run(api) {
      api.call("ruth", [["t", "Ruth again. Twelve point six at midnight, clear as a bell, and a dinghy gone off the point. Whatever you're mixed up in, I hope it was worth it."]], { noAnswer: true });
      api.flag("wxB"); api.flag("crossed"); api.flag("wxLate");
      api.clue("Mara crossed to Skerrow Rock without word from you (Buoy 46 read 12.6 km at midnight).");
    } },
    { id: "split", need: ["crossed"], delay: 120, run(api) {
      api.call("unknown", [["t", "[wind, then sea, close to the phone]"], ["t", "...it's me. I'm on it. I can't stay on the line."], ["t", "[three tones, close together]"], ["t", "...the rest of the door. Don't say them out loud. Don't send them to—"], ["t", "[the line goes dead]"]],
        { noAnswer: true, audio: "vm290", vm: "[wind and sea] ...it's me. I'm on it. I can't stay on the line. [tones] ...the rest of the door. Don't say them out loud. Don't send them to— [the line goes dead]" });
      api.flag("vmCode");
      api.clue("A voicemail from Mara, five days after she crossed. Tones in the middle: the rest of the door code?");
    } },
    { id: "w1", need: ["sawLog"], delay: 0.3, run(api) {
      api.sms("warden", "NOTICE. A device associated with this number has viewed restricted Saltmere Energy records. This session has been logged.");
    } },
    { id: "w2", need: ["leak2"], delay: 1, run(api) {
      api.sms("warden", "NOTICE. Thank you for your continued cooperation.");
    } },
    { id: "capReady", at: S => S.capAt || null, need: ["capReq"], run(api) {
      api.flag("capDone");
      api.mail("tidemark", "Your capture is ready", "Tidemark Archive has completed your capture request:\n\nsaltmere-energy.com/ops/s9-access\n\nView it in the archive: [tidemark.org](tidemark.org)\n\nTidemark is a volunteer archive. Captures are kept forever.", {});
    } },
    { id: "dex3", need: ["dexMet", "dropSet", "varga1"], delay: 4, run(api) {
      api.mail("dex", "Let's test Varga", "Varga emailed you too, didn't he? Reward for information. He wrote to three people I know.\n\nLet's find out what he does with a tip. Reply to him and say you saw Mara somewhere. Make it specific, a real place in town (Pier 2, the old cannery, the north jetty, the ferry terminal). NOT anywhere she might really be.\n\nThen watch the parking site for his car. Tell me where it turns up.\n\nDex", {});
      api.flag("baitOn");
    } },
    { id: "baitTicket", need: ["baitSent"], delay: 16, run(api) { api.S.baitAt = api.now() - 3 * H; api.flag("baitTicket"); api.ask("bait"); } },
    { id: "dexBait", need: ["baitTicket"], not: ["baitDone"], delay: 2, run(api) {
      api.mail("dex", "Anything?", "Has his car turned up anywhere? Check the parking site and tell me where.\n\nDex", {});
    } },
    { id: "jx", need: ["junoExposed"], delay: 2, run(api) {
      api.sms("juno", api.has("compromised") ? "you worked it out. a bit late." : "so you know. it doesn't matter. the door was never going to open for you.");
    } },
    { id: "mFake", need: ["fakeCaught"], delay: 1, run(api) {
      api.sms("mara", "Someone used my name and got the tide wrong. They're reading everything. You did right.", { tide: true, num: "555-0152" });
    } },
    { id: "mLeak", need: ["leak1"], not: ["mLeaked"], delay: 2, run(api) {
      api.flag("mLeaked"); api.trust("mara", -1);
      api.sms("mara", "Somebody knows about the recording who shouldn't. Did you tell someone? Don't. Not anyone.", { tide: true, num: "555-0139" });
    } },
    { id: "end", need: ["doorTried"], delay: 0.05, run(api) {
      if (api.has("compromised")) {
        api.sms("warden", "NOTICE. Station 9 remote access is locked. Thank you, " + api.name + ". You have been very helpful.");
        api.sms("juno", "for what it's worth, you did everything right except trust me.", { delay: 6 });
        api.ending("locked", 14);
      } else {
        api.sms("mara", "The door. That was you? It opened under my hand.", { tide: true, num: "555-0160" });
        if (api.has("burned")) api.sms("mara", "There was a boat waiting at Skerrow Rock. Saltmere's tender. Somebody told them where I'd be. I got past them in the dark, just.", { tide: true, num: "555-0160", delay: 5 });
        api.sms("mara", "Someone has been living in here. There's a kettle. There's a bed made with hospital corners. The camera at the end of the corridor is on.", { tide: true, num: "555-0160", delay: 10 });
        if ((api.S.trust.mara || 0) >= 2) { api.flag("camSent"); api.sms("mara", "I'm sending you what it sees.", { tide: true, num: "555-0160", delay: 15, att: [{ t: "photo", id: "cam" }] }); }
        else api.sms("mara", "I'm not sending you anything from in here. Not yet. Too many people have heard things from you that they shouldn't have.", { tide: true, num: "555-0160", delay: 15 });
        api.ending("open", 30);
      }
      if (api.has("junoExposed")) {
        if ((api.S.trust.dex || 0) >= 4) {
          api.flag("frontPage");
          api.mail("dex", "Tomorrow's front page", "We're running it. Saltmere's security desk posing as a victim to watch the people Mara trusted, with the number, the directory and the timings. My editor read it twice and said print it.\n\nIt's up now: [hpledger.news](hpledger.news). You're an unnamed source. Keep it that way.\n\nDex", { delay: 20 });
        } else {
          api.mail("dex", "The Juno story", "I wrote it. My editor won't run it. One source, who wouldn't tell me how they got involved and didn't help me check anything else. Her words: \"Bring me more than a phone number.\"\n\nIf you'd trusted me earlier, maybe I could have.\n\nDex", { delay: 20 });
        }
      }
    } }
  ];

  // ---------- Quick-reply choices ----------
  const CHOICES = {
    j1yes(api) { api.flag("j1said"); api.sms("juno", "i'm Juno. she found me the same way she found you i think. some file online. this is so weird", { delay: 2 }); },
    j1no(api) { api.flag("j1said"); api.sms("juno", "ha. ok. if you change your mind, i'm here. i don't think either of us is meant to do this alone", { delay: 2 }); },
    j3tell(api) {
      api.leak(); api.sms("juno", "station 9?? that's insane. thank you. i'll tell you if i find anything", { delay: 2 });
    },
    j3no(api) { api.sms("juno", "ok. let me know", { delay: 2 }); },
    j4send(api) { api.compromise("juno"); api.sms("juno", "got it. thank you. she'll be safe now", { delay: 3 }); },
    j4no(api) { api.sms("juno", "fine. i'm only trying to help her", { delay: 2 }); },
    dexTell(api) {
      api.flag("dexMet"); api.flag("dexTold"); api.trust("dex", 1);
      api.mail("dex", "Re: You looked up BKR 417", "Then you're in it too, whether you meant to be or not.\n\nHere's what I wrote when she went missing: [hpledger.news/mara-quill](hpledger.news/mara-quill). Read it properly. Mara notices things and expects other people to.\n\nI'll be in touch. Watch your phone.\n\nDex", { delay: 3 });
    },
    dexNo(api) {
      api.flag("dexMet");
      api.mail("dex", "Re: You looked up BKR 417", "Fair enough. You don't know me.\n\nRead this anyway: [hpledger.news/mara-quill](hpledger.news/mara-quill). If you change your mind, reply here.\n\nDex", { delay: 3 });
    },
    fakeSend(api) { api.compromise("fake"); api.sms("fake", "Thank you.", { delay: 2 }); },
    fakeTide(api) { api.sms("fake", "No time for that. The digits. Now.", { delay: 2 }); }
  };

  // ---------- Free replies with no open question ----------
  const PLACES = [["gannet", /skerrow|gannet|lighthouse|\brock\b/i], ["pier 2", /pier\s*(2|two)\b/i], ["cannery", /cannery/i], ["north jetty", /north\s*jetty|jetty/i], ["ferry terminal", /ferry/i], ["fish market", /fish\s*market/i], ["the marina", /marina/i]];

  function onReply(who, text, api) {
    const t = text.toLowerCase();
    if ((who === "juno" || who === "fake") && /4\D{0,3}1\D{0,3}8/.test(t)) { api.compromise(who); api.sms(who, who === "juno" ? "got it. thank you." : "Thank you.", { delay: 2 }); return true; }
    if ((who === "juno" || who === "fake" || who === "varga") && /\b(blog|recording|station|nine|awake|petrel|brandt)\b/.test(t)) api.leak();
    if (who === "fake") {
      if (/fake|impost|not you|not mara|wrong|tide|liar|who is this/.test(t)) {
        if (!api.has("fakeCaught")) { api.flag("fakeCaught"); api.trust("mara", 1); }
        api.sms("fake", "...", { delay: 3 }); return true;
      }
      api.sms("fake", "Please. The three digits. There isn't time.", { delay: 3 }); return true;
    }
    if (who === "mara") {
      if (api.S.a.geo && api.geoCheck(text, true)) { api.sms("mara", "You're not there. I'd know. Don't look it up: go and stand in front of it.", { tide: true, delay: 3 }); return true; }
      if (/fake|impost|pretend|someone.*(your|you)|not you|wrong tide/.test(t) && api.has("fakeSent") && !api.has("fakeCaught")) {
        api.flag("fakeCaught"); api.trust("mara", 1); return true;
      }
      if (api.has("crossed") || api.asking("mara")) return false;   // dark, or a question is open
      api.sms("mara", maraRemind(api.S), { tide: true, delay: 3 }); return true;
    }
    if (who === "varga") {
      if (api.has("baitSent")) { api.mail("varga", "Re: Mara Quill", "Thank you again, " + api.name + ". We are following up on everything.\n\nEllis", { delay: 6 }); return true; }
      const p = api.placeIn(text);
      if (p) {
        api.S.bait = p; api.flag("baitSent");
        if (p === "gannet") api.flag("burned");
        api.mail("varga", "Re: Mara Quill", "Thank you, " + api.name + ". This is exactly the kind of help we hoped for. We'll look into it straight away, discreetly and with Mara's safety in mind.\n\nIf she contacts you again, I'd be grateful to hear.\n\nWarmly,\nEllis", { delay: 5 });
        return true;
      }
      api.mail("varga", "Re: Mara Quill", "Thank you for writing. Could you tell me a little more: where, and when?\n\nEllis", { delay: 5 }); return true;
    }
    if (who === "juno") { api.flag("j1said"); api.sms("juno", ["same tbh", "i keep thinking she's in danger", "did she say anything else to you?", "lol yeah", "i'm here if you need to talk this through"][Math.floor(Math.random() * 5)], { delay: 3 }); return true; }
    if (who === "dex") {
      if (!api.has("dexMet")) api.flag("dexMet");
      if (/juno/.test(t) && !api.has("baitDone")) { api.mail("dex", "Re: Juno", "Who's Juno? Tell me more when you can. And did you try Varga?\n\nDex", { delay: 4 }); return true; }
      if (api.asking("dex")) return false;
      api.mail("dex", "Re:", ["Got it. Keep me posted.\n\nDex", "Noted. I'm chasing a couple of things here.\n\nDex", "Thanks. Careful what you put in writing.\n\nDex"][Math.floor(Math.random() * 3)], { delay: 5 }); return true;
    }
    if (who === "warden") { api.sms("warden", "This number does not accept replies.", { delay: 1 }); return true; }
    if (who === "tidemark") { api.mail("tidemark", "Automatic reply", "This mailbox is not monitored.", { delay: 1 }); return true; }
    return false;
  }

  // ---------- Leads (the notebook's Stuck? list) ----------
  // hints: [nudge (where to look), method (what to do there), answer]. nudge: a character's own hint, once,
  // if the lead is still open `after` game hours after it opened.
  const LEADS = [
    { id: "car", title: "Who owns the car at Pier 6?", open: S => S.f.start, done: S => S.f.carDone,
      hints: ["Open the photo and zoom in on the plate.", "Harrow Point has a parking site: search Seek for \"parking\", then look the plate up.", "The plate is BKR 417. The parking record names the driver, E. Varga. Reply to Mara: Varga."],
      nudge: { after: 1.5, run: api => api.sms("mara", "Still nothing? Tap the photo. Zoom in on the plate. The town puts its parking records online, and Seek will find them.", { tide: true, num: "555-0128" }) } },
    { id: "post", title: "Open Mara's locked post", open: S => S.f.blogKnown, done: S => S.f.postOpen || S.f.waterDone,
      hints: ["Pages have more in them than you see. In the browser, look at the page's source (</>).", "The source says the password is her boat's name. Her boat is in the photo in Dex's Ledger article: zoom in on the stern.", "The password is petrel."],
      nudge: { after: 4, run: api => api.sms("mara", "Read my page properly. All of it, including the part browsers don't show you.", { tide: true, num: "555-0131" }) } },
    { id: "water", title: "What does the water say?", open: S => S.f.postOpen, done: S => S.f.waterDone,
      hints: ["Play the recording faster. Watch the strip as it plays.", "Long and short pulses: Morse code. Seek can find a Morse table (ref.signals.org).", "It spells NINE AWAKE. Reply to Mara: nine awake."],
      nudge: { after: 3, run: api => api.sms("mara", "It's too slow for ears. Make it faster and it'll talk.", { tide: true, num: "555-0131" }) } },
    { id: "drop", title: "Read Mara's dead drop", open: S => S.f.dropLive, done: S => S.f.dropDone,
      hints: ["The Ledger's classifieds. The pairs of numbers point into something you've already read.", "Paragraph, then word, in Dex's article about Mara. The message names someone in town: leave her a message with the word it gives you.", "It reads ASK RUTH ABOUT THE KEEPERS LOG. Call Ruth on 555-0146, press 2, and leave the message \"keepers log\"."] },
    { id: "archive", title: "Compare the Station 9 page with its past", open: S => S.f.blogDown, done: S => S.f.capReq,
      hints: ["Tidemark (tidemark.org) keeps old copies of pages.", "Look at the source of Saltmere's Station 9 page as it is now. A page you can't open yourself can still be captured by Tidemark.", "Ask Tidemark to capture saltmere-energy.com/ops/s9-access."],
      nudge: { after: 6, run: api => api.sms("mara", "Tidemark. It remembers what Saltmere would rather forget.", { tide: true, num: "555-0139" }) } },
    { id: "geo", title: "Go out and look (field card)", open: S => S.f.geoAsked, done: S => S.f.geoDone || S.f.crossed,
      hints: ["Open the field card in Mara's message. It picks somewhere real near you.", "Go there in daylight and tap I'm here on the card: the question only appears once your phone says you're there. Then reply to Mara.", "Can't get out? On the field card, tap \"I can't get out\" for something you can read from here."] },
    { id: "wait", title: "Wait for Tidemark's capture", open: S => S.f.capReq, done: S => S.f.sawLog,
      hints: ["Captures take about a week. Tidemark emails you when it's done.", "Open the finished capture on tidemark.org and read every line.", "The badge log shows BRANDT, I. used Station 9's door three days ago, and links to the door panel."] },
    { id: "crew", title: "Name the old Station 9 crew for Dex", open: S => S.a.brandt, done: S => S.f.brandtDone,
      hints: ["Saltmere's page doesn't list a crew now. It used to.", "Tidemark's oldest snapshot of the Station 9 page has the crew list. One name is marked in memoriam.", "Reply to Dex: Ilse Brandt."],
      nudge: { after: 3, run: api => api.mail("dex", "Re: Station 9 crew", "Don't read their site as it is today. Read it as it was. Somebody must keep old copies.\n\nDex", {}) } },
    { id: "buoy", title: "Watch Buoy 46 at midnight", open: S => S.f.digits, done: S => S.f.wxB,
      hints: ["The harbour site's Buoy 46 log only keeps twelve hours. Check it after midnight.", "Find the 00:00 row and read the visibility, in kilometres. Tell Mara.", "Midnight one reads 4.2 km. Midnight two reads 12.6 km. Reply to Mara with the number."] },
    { id: "bait", title: "Bait Varga, then find his car", open: S => S.f.baitOn, done: S => S.f.baitDone,
      hints: ["Reply to Varga's email with a place in town, not where Mara really is.", "A day later, look up his plate (BKR 417) on the parking site again.", "Reply to Dex with the place where Varga's new ticket was written (the place you told Varga)."] },
    { id: "juno", title: "Who is Juno?", open: S => S.a.junoWho, done: S => S.f.junoExposed,
      hints: ["Call Juno's number from the Phone keypad.", "Saltmere's site has a staff directory with phone numbers. Compare.", "555-0163 is Saltmere's WARDEN desk. Reply to Dex: the Warden desk, Saltmere security."],
      nudge: { after: 4, run: api => api.mail("dex", "Re: Juno", "Simplest thing first: ring her number and listen to who answers.\n\nDex", {}) } },
    { id: "door", title: "Open Station 9's door", open: S => S.f.vmCode && S.f.sawLog, done: S => S.f.doorTried,
      hints: ["The voicemail's tones are three digits. Play it with the spectrum showing.", "Each tone is two pitches, one low and one high. Seek can find a phone-tone table. Then use the door panel linked from Tidemark's capture.", "The tones are 2, 9, 0. Enter 418290 on saltmere-energy.com/ops/s9-door."],
      nudge: { after: 6, run: api => api.mail("dex", "Those tones", "If Mara sent you phone tones: every key on a phone makes two notes at once, one low and one high. There are tables for it. I learned that chasing a story about a hacked switchboard.\n\nDex", {}) } }
  ];

  // When nothing is asked of you, Mara says again what she is waiting for, instead of a stock line.
  const MARA_SAYS = {
    car: "Not now. The car at Pier 6: whose is it? Find the plate, find the name, send me the name.",
    post: "My locked post. The password is on the page itself, in the part browsers don't show you.",
    water: "The recording. Tell me what the water says.",
    drop: "My ad in the Ledger. Read it and do what it says. Don't tell me here.",
    archive: "Two things on that Station 9 page. The old copy has a crew list: Dex wants the name that never left. And the page as it is now has a note in its source, the </> button. It points somewhere you can't go. Tidemark can.",
    geo: "The field card. Go and stand where I sent you, then send me the answer.",
    wait: "Tidemark is capturing that page for you. Wait for their email, then read every line.",
    crew: "Dex asked you for a name. Answer him, not me.",
    buoy: "Buoy 46. Read it after midnight and send me the visibility.",
    bait: "Varga. Feed him a place, then watch where his car goes.",
    juno: "Dex is asking about Juno. Help him.",
    door: "The door takes six digits. You have three. The rest came from someone who can't text."
  };
  function maraRemind(S) {
    const l = LEADS.find(x => MARA_SAYS[x.id] && x.open(S) && !x.done(S));
    if (l) return MARA_SAYS[l.id];
    const w = WAITS.find(x => x.show(S));
    if (w) return "Nothing to do but wait. " + w.text + ".";
    return ["Not now.", "Keep your messages short. Someone reads them."][Math.floor(Math.random() * 2)];
  }

  // Things the player is waiting on, shown on the Stuck? page so a wait never looks like being stuck.
  const WAITS = [
    { show: S => S.f.dropSet && !S.f.dropLive, at: S => S.dropAt, text: "The next Ledger edition, with Mara's classified ad" },
    { show: S => S.f.capReq && !S.f.capDone, at: S => S.capAt, text: "Tidemark's capture of the page you asked for" },
    { show: S => S.f.digits && !S.f.wxA && S.wx, at: S => S.wx.a, text: "Midnight, and Buoy 46's reading" },
    { show: S => S.f.wxA && !S.f.wxB && S.wx, at: S => S.wx.b, text: "The next midnight, and Buoy 46's reading" },
    { show: S => S.f.crossed && !S.f.vmCode, text: "Mara has gone dark. She said the rest of the code would come from someone who can't text." },
    { show: S => S.f.baitSent && !S.f.baitTicket, text: "Varga acting on your tip. Give it a day." }
  ];

  window.UT_STORY = { PEOPLE, NUMBERS, ASKS, BEATS, CHOICES, LEADS, WAITS, PLACES, onReply,
    ENDINGS: {
      open: { title: "Open line", text: "The door to Station 9 opened for Mara, and nobody else had the code. Someone has been living out there for three years." },
      locked: { title: "Locked out", text: "You gave the first digits to someone who wasn't who they said. Saltmere changed the code. Station 9 is shut, and Mara has gone quiet." }
    } };
})();
