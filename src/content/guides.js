// Text of the NEON RIFT guides. The numbers come from hosting/neon-rift/neon_rift.html:
// when the game's balance changes, update them here and change UPDATED.
// A section can have: p (paragraphs), list (bullets), table ({ head, rows }).
export const GAME_VERSION = "3.3";
export const UPDATED = "19 December 2026";

export const GUIDES = [
  {
    slug: "how-to-play",
    title: "How to play NEON RIFT",
    description: "Controls for keyboard and touch, how waves, shields and level-ups work, and eight habits that will carry your first runs past the early bosses.",
    intro:
      "NEON RIFT is a top-down arena shooter. You fight waves of machines, pick upgrades as you level, and face a boss every fifth wave. It runs in your browser, so there is nothing to install. This page covers what you need for a good first run.",
    sections: [
      {
        h: "Controls on a computer",
        table: {
          head: ["Key", "What it does"],
          rows: [
            ["W A S D", "Move"],
            ["Mouse", "Aim"],
            ["Left click (hold)", "Fire"],
            ["Space", "Dash. You can't be hurt during the dash itself."],
            ["E", "Your class ability"],
            ["R", "Your ultimate, once it is charged"],
            ["1–3, Q or mouse wheel", "Switch between unlocked weapons"],
            ["Z, X, C", "Pick a level-up card without stopping"],
            ["Tab (hold)", "Your stats, upgrades and the squad scoreboard"],
            ["F / Esc", "Fullscreen / pause"],
          ],
        },
      },
      {
        h: "Controls on a phone or tablet",
        p: [
          "Touch controls switch on by themselves. Drag anywhere on the left side to move, and drag on the right side to aim. You fire for as long as you hold the right thumb down, and aim assist pulls your shots towards nearby targets. A quick tap on the right side dashes.",
          "If two sticks feel like too much, open Settings and change Touch Aiming to Auto-aim. The game then picks targets and fires for you, and you only have to move.",
        ],
      },
      {
        h: "How a run works",
        p: [
          "Destroyed machines drop XP shards. Walk near them to collect them, and each level gives you a choice of three upgrades. In solo the game keeps going while the cards are on screen. If you don't choose, your selected build picks for you after a short countdown.",
          "The Assault class starts with 100 health and 40 shield, and the others are close to that. Damage hits the shield first, and the shield comes back after a few seconds without being hit. Health doesn't, so treat the shield as your real budget: spend it, back off, let it refill.",
          "Every fifth wave is a boss. Beating it warps you to the next sector, where the arena gets new hazards and the enemies get a new advantage.",
        ],
      },
      {
        h: "Eight habits for your first runs",
        list: [
          "Keep moving. From version 3.3 the Rift punishes camping: stay in one small area for 6 seconds and you get a warning, then strikes land on your position, each stronger than the last.",
          "Dash through bullets, not away from them. The dash is short and takes 1.5 seconds to recharge, so use it to cross a line of fire.",
          "Shoot the Warden Drone first. It halves the damage taken by every enemy near it.",
          "Kill Bombers at range. They light a fuse when they get close.",
          "Chase the golden Rift Courier when it appears. It escapes after 18 seconds, and catching it gives guaranteed power-ups.",
          "Take one defensive upgrade for every two offensive ones until you know the boss patterns.",
          "Save your ultimate for the second half of a boss fight, when its attacks get faster.",
          "Follow a featured build while you learn. The card marked as the build pick is a safe choice.",
        ],
      },
    ],
  },
  {
    slug: "classes",
    title: "Class guide: Assault, Support, Vanguard and Mage",
    description: "What each NEON RIFT class does, its ability and ultimate, its three weapons, and which featured build to start with.",
    intro:
      "There are four classes, and each has its own passive, ability, ultimate and set of three weapons. Nobody can carry another class's signature weapon, so the choice you make before a run matters more than any single upgrade.",
    sections: [
      {
        h: "Quick comparison",
        table: {
          head: ["Class", "Good at", "Ability (E)", "Cooldown", "Ultimate (R)"],
          rows: [
            ["Assault", "Steady damage", "Overdrive", "16 s", "Orbital Strike"],
            ["Support", "Keeping a squad alive", "Aegis Dome", "14 s", "Sanctuary"],
            ["Vanguard", "Holding enemies in place", "Bulwark", "16 s", "Titan Form"],
            ["Mage", "Crowds and burst damage", "Blink Nova", "7 s", "Arcane Singularity"],
          ],
        },
      },
      {
        h: "Assault",
        p: [
          "Assault has +15% damage and +10% fire rate from the first second, and nothing complicated to manage. Overdrive doubles your fire rate for 5 seconds and adds 25% damage and 15% speed. Orbital Strike drops 12 blasts where you are aiming.",
          "Its kit is the Storm Carbine, Pulse Rifle and Missile Pod. Start with the Frontline Gunner build. It takes health and shields early, and Phoenix Protocol later gives you a second life. Storm Glass Cannon hits much harder with critical hits, but you have to stay at range.",
        ],
      },
      {
        h: "Support",
        p: [
          "Support starts with 75 shield instead of 40, recharges it faster, heals nearby allies for 4 health per second and revives twice as fast. The price is slightly lower damage.",
          "Aegis Dome lasts 6 seconds. It stops enemy fire, heals everyone inside, gives them +20% damage and picks up downed allies. Drop it on a downed teammate instead of standing still to revive. Sanctuary revives the whole squad wherever they are, so it is worth holding back for a bad moment.",
          "The kit is the Mender Beam, Pulse Rifle and Orbital Array. The beam hurts enemies and heals every ally it passes through, so line up shots through your own team. Field Medic is the easiest build. Battle Priest is better when you play with only one friend.",
        ],
      },
      {
        h: "Vanguard",
        p: [
          "Vanguard has 130 health, 10% armour and +8% damage, and moves a little slower. Bulwark halves damage for 3 seconds, knocks enemies back and forces the ones nearby to attack you. Titan Form turns you into a giant for 6 seconds with 60% less damage taken.",
          "Inferno is a short-range flamethrower. The Breach Hammer, available from level 3, swings in a wide arc, hits everything in front of you and gives back a little shield for each enemy hit. Use Inferno on single targets and the hammer on groups. The Missile Pod covers long range.",
          "In co-op, use Bulwark before your team is in trouble, not after. Iron Wall is the safest build.",
        ],
      },
      {
        h: "Mage",
        p: [
          "Mage has only 95 health, but its hits can jump to nearby enemies as lightning. Blink Nova teleports you towards your aim and leaves a frost blast at both ends. Each one deals 60 damage and slows by 60%, and you get +30% damage for 2.5 seconds.",
          "With a 7-second cooldown, Blink is both your escape and your best opener. Arcane Singularity pulls enemies into a black hole for 5 seconds and then explodes, which works best when a wave has just arrived and is still bunched up.",
          "The kit is the Arc Staff, Orbital Array and Rail Gun. Storm Caller is the natural first build. Railmancer is the one for killing bosses.",
        ],
      },
      {
        h: "Which one first?",
        p: [
          "Playing solo, start with Assault. Playing with friends, the first missing role is usually Support, and a squad with a Support and a Vanguard survives far longer than four damage dealers. Bots follow the same idea: when you fill a lobby with them, they take Support first, then Vanguard, Mage and Assault.",
        ],
      },
    ],
  },
  {
    slug: "weapons-and-upgrades",
    title: "Weapons, upgrades and builds",
    description: "All ten NEON RIFT weapons, when you unlock them, the upgrades that matter most, and how builds and share codes work.",
    intro:
      "You start a run with your class's signature weapon, which gets +15% damage. Two more weapons can appear as level-up cards: the first from level 3 and the second from level 6. Everything after that is about the upgrades you stack.",
    sections: [
      {
        h: "The weapons",
        table: {
          head: ["Weapon", "Used by", "How it feels"],
          rows: [
            ["Storm Carbine", "Assault (signature)", "Three-round bursts, fast and accurate"],
            ["Mender Beam", "Support (signature)", "Damages enemies and heals allies it passes through"],
            ["Inferno", "Vanguard (signature)", "Short-range flames that burn through crowds"],
            ["Arc Staff", "Mage (signature)", "Lightning that locks on and chains"],
            ["Pulse Rifle", "Assault, Support", "Rapid fire, easy to aim"],
            ["Missile Pod", "Assault, Vanguard", "Slow, heavy blasts that home in on targets in front of you"],
            ["Breach Hammer", "Vanguard", "Wide melee swing, gives back shield"],
            ["Orbital Array", "Support, Mage", "Orbs circle you and damage what they touch"],
            ["Rail Gun", "Mage", "A slow beam that goes through a whole line of enemies"],
            ["Rift Shotgun", "No class at the moment", "Left the Vanguard kit in version 2.6"],
          ],
        },
      },
      {
        h: "Upgrades worth knowing",
        p: ["Cards come in four rarities: common, rare, epic and legendary. These are the ones that change how a run plays."],
        list: [
          "Twin Barrel (epic) adds a projectile, two orbs for the Orbital Array, or 20% damage and a wider swing for the hammer.",
          "Piercing Rounds (rare) lets shots pass through one more enemy. It is strong in crowds and does nothing extra against a boss alone.",
          "Targeting Matrix (rare) and Lethal Precision (epic) belong together. Critical damage is wasted without critical chance, so take chance first.",
          "Phase Capacitor (rare) cuts the dash cooldown by 20% each time. It is the best defensive card for anyone who can dodge.",
          "Overcharged Cells (epic) doubles shield recharge and shortens the delay before it starts.",
          "Rift Overdrive (legendary) multiplies damage by 1.35 and fire rate by 1.25.",
          "Phoenix Protocol (legendary) revives you once at 60% health. You can take it up to three times in a run, but only after the last one is used.",
        ],
      },
      {
        h: "Limits that stop a build running away",
        p: [
          "Some things have a ceiling. Stacked fire-rate bonuses stop at four times the normal rate, and at 2.2 times for the Missile Pod. Armour stops at 45%. A shield can refill at most 45% of its maximum per second. Once you are near a limit, spend the next card on something else.",
        ],
      },
      {
        h: "Builds and share codes",
        p: [
          "The Builds screen has 12 featured builds, three per class, each split into early, mid and late picks. With auto-pick on, the game takes the next upgrade in your build after a countdown, and you can always tap a different card.",
          "You can copy a featured build, change the order and save it on your device. Share Code turns it into text starting with NRB1. Send that to a friend, they paste it into Import Code, and they have the same build.",
        ],
      },
    ],
  },
  {
    slug: "enemies-and-hazards",
    title: "Enemies, arena traits and hazards",
    description: "Every NEON RIFT enemy and how to deal with it, plus the traits enemies gain from each arena and sector.",
    intro:
      "The enemies are simple one at a time. What makes a wave hard is the mix, and the traits that the arena and the sector add on top. Learning what to shoot first is worth more than most upgrades.",
    sections: [
      {
        h: "What to shoot first",
        table: {
          head: ["Enemy", "What it does", "How to handle it"],
          rows: [
            ["Warden Drone", "Halves damage to enemies near it", "First target, always"],
            ["Bomber", "Runs in, lights a fuse, explodes", "Shoot early, or dash away from the fuse"],
            ["Ranged", "Keeps its distance, charges, then fires", "Use walls, and close in between shots"],
            ["Runner", "Very fast, comes from the side", "Back towards open space and let it come to you"],
            ["Splitter", "Bursts into three fast mites", "Kill it away from you, then clear the mites"],
            ["Chaser", "Hunts you in packs", "Circle the pack so it bunches up"],
            ["Tank", "Slow, tough, hits hard", "Leave it for last and stay out of reach"],
            ["Rift Courier", "Doesn't attack, runs away with loot", "Chase it: it leaves after 18 seconds"],
          ],
        },
      },
      {
        h: "Arena traits",
        p: ["From wave 3, some enemies carry the trait of the arena you chose. Elites always have it from wave 5. Marked enemies give 50% more XP."],
        table: {
          head: ["Arena", "Layout", "Trait"],
          rows: [
            ["The Grid", "Wide open, no cover", "Overclocked: sudden bursts of speed at you"],
            ["Circuit", "Rows of pillars", "Phase Shift: blinks closer"],
            ["Fortress", "A central keep with cover", "Armor Plated: a layer to break before health"],
            ["Rift Core", "A broken ring of walls", "Volatile: explodes just after it dies"],
          ],
        },
      },
      {
        h: "Sectors and terrain traits",
        p: ["Each boss you beat moves you to the next sector. From the second one on, enemies can also carry a terrain trait, shown by a dashed ring. One enemy can have both."],
        table: {
          head: ["Sector", "What changes", "Terrain trait"],
          rows: [
            ["Neon Grid", "The starting sector", "None"],
            ["Molten Core", "Enemies move 12% faster", "Enraged: below 40% health they speed up and hit harder"],
            ["Toxic Sprawl", "Many more ranged enemies", "Regenerating: they heal if you stop hitting them"],
            ["Void Abyss", "Elites appear far more often", "Phase Cloak: ghostly for a moment, taking 70% less damage"],
            ["Solar Crown", "Enemies have 18% more health", "Solar Shield: blocks one hit, back after 6 seconds"],
          ],
        },
      },
      {
        h: "Hazards on the floor",
        list: [
          "Lava burns everything that touches it, including enemies. Pull a pack across it.",
          "Acid slows and damages. Never fight a Runner while standing in it.",
          "Gravity wells pull you in. Dash out sideways instead of walking against the pull.",
          "Solar vents erupt on a rhythm. Watch one cycle before you cross.",
        ],
      },
      {
        h: "Rift events",
        p: [
          "From wave 2, a random event starts every 45 to 75 seconds, except during bosses. Gold Rush doubles XP and triples power-up drops. Overcharge gives +50% damage and XP. Blood Moon also doubles XP, but enemies are faster and hit harder. Meteor Shower strikes hit enemies as well as you, so stand where the swarm will follow you into them.",
        ],
      },
    ],
  },
  {
    slug: "bosses",
    title: "Boss guide: all five bosses and how to beat them",
    description: "Attack patterns, second phases and practical advice for the Rift Colossus, Void Stalker, Hive Queen, Prism Warden and Null Seraph.",
    intro:
      "A boss arrives on every fifth wave, always in this order: Colossus on wave 5, Stalker on 10, Hive Queen on 15, Prism Warden on 20 and Null Seraph on 25. Then they start again, tougher. All five work the same way in one respect: at half health they change form, can't be hurt for a moment, and come back faster with more of each attack. Almost every attack is drawn on the floor before it lands, so your eyes matter more than your damage.",
    sections: [
      {
        h: "Before the fight",
        list: [
          "Boss health follows your squad's real damage, so a strong build shortens the fight less than you might expect. Plan to survive at least 25 seconds of full attack.",
          "Don't empty your ultimate into the change of form. The boss can't be hurt until it finishes.",
          "Dealing boss damage charges your ultimate, so using it early in the fight often means you get it again.",
        ],
      },
      {
        h: "Rift Colossus",
        p: [
          "The big, slow one. It slams marked circles on your position, sends out rings of bullets, and scatters a field of delayed blasts around you. In the second phase it goes from three slams to five and fires twice as many rings.",
          "Keep walking in one direction during slams, because each circle is aimed at where you were. For the rings, stay at medium range where the gaps are wider. When the orange field appears, leave the area completely instead of looking for a gap inside it.",
        ],
      },
      {
        h: "Void Stalker",
        p: [
          "Fast and thin. It teleports near you, charges in a straight line and fires short fans of bullets. After half health it chains three charges and leaves a ring of bullets when it reappears.",
          "Its landing spot is marked for about half a second before it appears. Move away from the mark, not just off it. Dash sideways across a charge, and do your damage in the short pause after the last one.",
        ],
      },
      {
        h: "Hive Queen",
        p: [
          "She summons five machines at a time, spits acid that stays on the floor, and charges across the arena. In the second phase it is seven machines, more acid, and pools that last 7 seconds instead of 5.",
          "The real danger is running out of floor. Lead the acid to one side of the arena and fight on the other. Clear each brood quickly, because it also gives you XP and power-ups in the middle of the fight.",
        ],
      },
      {
        h: "Prism Warden",
        p: [
          "This is the laser fight. Beams sweep around it like clock hands, two at first and three later. It also draws cages of lines that fire after a short delay, and sprays spirals of bullets.",
          "When the sweep starts, look at which way the beams turn and walk the same way. Being closer helps, because the beam moves more slowly near the middle. For the cages, find a wide gap between lines and stand still in it.",
        ],
      },
      {
        h: "Null Seraph",
        p: [
          "It pulls you towards itself through the whole fight, and the pull is stronger in the second phase. It launches slow orbs that follow you and sends out rings of bullets with one gap in each.",
          "Dashing ignores the pull, so never let your dash sit unused, and never use it just to move faster. For the rings, find the gap first and then move. The gap shifts a little from one ring to the next. The orbs turn slowly, so lead them past you and cut back.",
        ],
      },
    ],
  },
  {
    slug: "modes-and-multiplayer",
    title: "Game modes and playing with friends",
    description: "How Co-op, Deathmatch, Rift Royale and Rift FPS work, how to host a lobby and share its code, and how bots fill empty slots.",
    intro:
      "You can play alone, with bots, or with up to ten people in one lobby. Multiplayer works between the web version and the Android app, and nobody needs an account.",
    sections: [
      {
        h: "The modes",
        table: {
          head: ["Mode", "Goal", "Ends when"],
          rows: [
            ["Co-op", "Survive waves and bosses together", "The squad is wiped out"],
            ["Deathmatch", "Every player for themselves, no machines", "Someone reaches 15 kills, or 6 minutes pass"],
            ["Rift Royale", "Fight the machines and each other for points", "10 minutes pass"],
            ["Rift FPS", "Co-op rules in first person, in 3D", "The squad is wiped out"],
          ],
        },
      },
      {
        h: "Hosting a lobby",
        p: [
          "Choose Multiplayer, then Host game. Pick a mode and an arena, and share the invite link or the four-letter lobby code. Friends can also open the Game page on this site and join any lobby from the list there.",
          "The host's device runs the match for everyone, so the person with the strongest computer and the most stable connection should host. If the host closes the game, the match ends.",
        ],
      },
      {
        h: "Co-op rules that surprise people",
        list: [
          "A downed player has 25 seconds before bleeding out, and then stays out until the wave ends.",
          "Teammates share 35% of the XP you collect, so one player grabbing every shard still holds everyone back a little. Spread out.",
          "Rift Pressure measures how strong your squad is and raises enemy health and damage to match. High pressure also means better rewards.",
          "Only the host can pause, and pausing freezes the match for the whole squad.",
        ],
      },
      {
        h: "Points in Rift Royale",
        p: [
          "Normal machines give 1 point and heavy ones 3. Another player is worth 10 and a boss 50. One player is worth ten Chasers, so watch for anyone who is already hurt, and be there when the boss is about to fall.",
        ],
      },
      {
        h: "Rift FPS",
        p: [
          "This is the same co-op game seen through your visor. Click the game to lock your aim, look with the mouse and move with W A S D. Red arrows warn you about enemies outside your view. It needs a desktop browser with WebGL 2, so phones keep the top-down view.",
        ],
      },
      {
        h: "Not enough friends online?",
        p: [
          "The host can turn bots on and choose a squad size from 2 to 10. Bots revive teammates, use their abilities and step aside when a real player joins. If someone loses their connection, a bot takes over with the same level, weapons and upgrades. For solo play, AI Squad brings one to three bots with you, but those runs don't count for the leaderboard.",
        ],
      },
    ],
  },
  {
    slug: "ranks-daily-challenge-leaderboard",
    title: "Daily challenge, ranks and the leaderboard",
    description: "How NEON RIFT scores a run, the five daily challenge twists, all eight ranks, and what to spend meteorites on.",
    intro:
      "Every run earns something, even a short one. This page explains how the score is worked out, what the daily challenge changes, and how ranks and meteorites add up.",
    sections: [
      {
        h: "How the score works",
        p: [
          "A solo score is 10 points per kill, 500 per boss and 200 per wave. On Hard, the total is multiplied by 1.5. For example, 300 kills, two bosses and wave 12 make 3,000 + 1,000 + 2,400 = 6,400 points, or 9,600 on Hard.",
          "The server works out the score itself and rejects runs that aren't possible. There are boards for best wave, high score, online kills and the daily challenge. The weekly boards reset every Monday, and web and Android players share them.",
        ],
      },
      {
        h: "The daily challenge",
        p: ["Everyone gets the same twist each day, and it changes at midnight UTC. Choose Run: Daily Challenge on the class screen."],
        table: {
          head: ["Twist", "What changes", "What works"],
          rows: [
            ["Glass Cannon", "Half health, +60% damage", "Stay at range and take shield cards over health"],
            ["The Swarm", "50% more enemies with 30% less health", "Anything that hits groups"],
            ["Giants", "Fewer enemies, double health, double XP", "Critical hits and the Rail Gun"],
            ["Rift Storm", "An event every 20 seconds", "Keep moving and grab drops during Gold Rush"],
            ["Elite Guard", "Three times the elites, +50% XP", "Learn your arena's trait, because elites carry it"],
          ],
        },
      },
      {
        h: "Ranks",
        p: ["Runs give Rift XP, about 1 for every 100 points. Your rank shows next to your name on the leaderboard."],
        table: {
          head: ["Rank", "Rift XP needed"],
          rows: [["Recruit", "0"], ["Runner", "100"], ["Striker", "300"], ["Veteran", "700"], ["Elite", "1,500"], ["Riftwalker", "3,000"], ["Voidborn", "6,000"], ["Legend", "12,000"]],
        },
      },
      {
        h: "Meteorites and the Armory",
        p: [
          "Meteorites are earned by playing. You spend them in the Armory on ship colours (250 to 900), name colours for the leaderboard (400 to 800) and boosts that last one solo run (40 to 80). The boosts are small: 8 seconds of protection at the start, one free upgrade, or better drops until wave 5.",
        ],
        list: [
          "One-time bonuses: 50 for your first boss, then 100, 250 and 500 for reaching waves 10, 20 and 30 solo.",
          "Playing again within 15 minutes adds 10% per run in a row, up to 50%.",
          "Online matches with at least one other person give 25% more.",
          "Higher Rift Pressure can double what a run earns.",
        ],
      },
    ],
  },
  {
    slug: "how-it-was-built",
    title: "How I built NEON RIFT",
    description: "A ten-player browser game in a single HTML file, hosted on a home PC: the networking, the server, the Android app and what I would warn others about.",
    intro:
      "NEON RIFT is one HTML file of plain JavaScript and a small Node.js server, and it all runs on a Windows PC at my home in Mauritius. This is how the pieces fit together, and what I had to change along the way.",
    sections: [
      {
        h: "One file, no game engine",
        p: [
          "The whole game is a single HTML page of about 585 KB, and roughly 160 KB once compressed for download. The top-down view is drawn on a 2D canvas. Rift FPS uses WebGL 2 to show the same arenas, enemies and projectiles in 3D.",
          "Keeping everything in one file means a player needs one request to start, and an update means replacing one file. The cost is a very long file, so it is split into clearly named sections.",
        ],
      },
      {
        h: "One player runs the match",
        p: [
          "The server doesn't know the rules of the game. One player's browser is the host: it moves the enemies, checks the hits and sends a snapshot to everyone else. Other players send only their own actions. The Node.js server creates the rooms and passes messages along over WebSockets, and it has no outside dependencies.",
          "That keeps the server light enough for a home PC, because ten players in a match cost it little more than forwarding text. Snapshots are compressed once and then sent to everyone, instead of being compressed again for each player. The trade-off is that a weak host makes the match worse for everyone.",
        ],
      },
      {
        h: "Hosting it from home",
        list: [
          "Caddy sits in front and gets HTTPS certificates on its own.",
          "My internet provider changes my address, so a small task updates DuckDNS every five minutes, and the domain follows.",
          "Windows Task Scheduler starts each server at boot, before anyone signs in, and restarts it five seconds after a crash.",
          "Only ports 80 and 443 are open. Everything else stays on the machine.",
          "This website is hosted separately, so it stays online even when the PC doesn't.",
        ],
      },
      {
        h: "The Android app",
        p: [
          "The app is a thin shell around the same page, made with Capacitor. At launch it asks the server whether there is a newer version of the game, downloads it if so, and otherwise uses the copy that came with the app. A balance change reaches phones without a new release on Google Play, and solo still works with no connection.",
        ],
      },
      {
        h: "Balancing with numbers",
        p: [
          "In an early co-op version, shared XP pushed each player to about level 44 by wave 19, against 34 for someone playing alone. Squads were simply out-levelling the enemies. I cut the shared XP from 60% to 35% and added Rift Pressure, which estimates how strong each build is and scales the enemies to match.",
          "It was capped at three times at first. Late-game squads outgrew that and stood still while everything melted, so version 3.3 raised the cap to 15 and added strikes against camping.",
        ],
      },
      {
        h: "What I would tell someone starting",
        list: [
          "Work out scores on the server. Anything the browser sends can be changed by the player.",
          "Decide early what happens when the host leaves or someone disconnects. I added bots that take over a lost player's character.",
          "Test on a real phone as early as you can. Touch controls, screen sizes and slower graphics each needed their own work.",
          "A home server has one weak spot: the home. If the PC or the internet goes down, so does multiplayer. The game says so clearly and lets you keep playing solo.",
        ],
      },
    ],
  },
];

export const PATCH_NOTES = [
  { v: "3.3", title: "The Rift fights back", notes: ["Rift Pressure can now climb to 15 times instead of 3, so late waves keep up with strong builds. The bonus loot still tops out at +100%.", "Rift Lock: staying in one small area for more than 6 seconds brings strikes down on you.", "Boss health follows your squad's real damage, so a boss lasts at least 25 seconds.", "Missiles have to be aimed, fire-rate bonuses are capped, and Phoenix Protocol is limited to three per run."] },
  { v: "3.2", title: "Terrain traits", notes: ["From the second sector, some enemies gain a trait from the terrain: Enraged, Regenerating, Phase Cloak or Solar Shield.", "Solo runs now use Rift Pressure in the same way as co-op."] },
  { v: "3.1", title: "Arena traits", notes: ["Each arena gives some of its enemies a matching power from wave 3.", "The results screen shows your next goal, such as the points needed to pass the player above you.", "Playing again within 15 minutes builds a streak that earns more meteorites."] },
  { v: "3.0", title: "Rift ranks", notes: ["Eight ranks, meteorites and the Armory.", "A daily challenge that is the same for everyone, with its own leaderboard.", "AI Squad: take one to three bots into a solo run.", "Three new events: Ambush, Jackpot and Overcharge."] },
  { v: "2.9", title: "Leaderboard", notes: ["Shared weekly and all-time boards for web and Android players."] },
  { v: "2.8", title: "Your feedback", notes: ["Level-ups in solo no longer stop the game.", "Fullscreen button, a cleaner phone screen, and an FPS and ping readout."] },
  { v: "2.7", title: "Rift FPS", notes: ["The co-op game in first person and full 3D, with the same waves, bosses and builds."] },
  { v: "2.6", title: "Breach Hammer", notes: ["A real melee weapon for the Vanguard, plus +8% base damage. The Rift Shotgun leaves its kit."] },
  { v: "2.5", title: "Bot fill", notes: ["Bots can fill empty slots and take over for players who lose their connection."] },
  { v: "2.4", title: "Builds", notes: ["Twelve featured builds, a build editor, and share codes."] },
  { v: "2.3", title: "Co-op balance", notes: ["Shared XP reduced from 60% to 35%.", "First version of Rift Pressure."] },
  { v: "2.2", title: "Squad pause", notes: ["The host can pause a co-op match for everyone."] },
  { v: "2.1", title: "Mobile", notes: ["Touch controls, auto-aim and layouts for phones and tablets."] },
  { v: "2.0", title: "Class select and stats", notes: ["Class cards, a live stats panel and the squad scoreboard."] },
  { v: "1.9", title: "Rift events", notes: ["Signature weapons for each class, random events and the announcer."] },
  { v: "1.0 to 1.8", title: "The road here", notes: ["From a solo shooter to four classes, five bosses, power-ups and lobbies for ten players."] },
];
