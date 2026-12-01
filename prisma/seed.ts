import prisma from "../src/lib/prisma";

const SEED_USERS = [
  {
    clerkId: "seed_clerk_01",
    email: "maya.lin@example.com",
    username: "mayalin",
    name: "Maya Lin",
    bio: "Design engineer. Obsessed with typography, micro-interactions, and fast interfaces.",
    location: "San Francisco, CA",
    website: "https://mayalin.design",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_02",
    email: "arjun.mehta@example.com",
    username: "arjunm",
    name: "Arjun Mehta",
    bio: "Building distributed systems and tinkering with Rust + Postgres.",
    location: "Bengaluru, India",
    website: "https://arjun.dev",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_03",
    email: "claire.dubois@example.com",
    username: "claired",
    name: "Claire Dubois",
    bio: "Product photographer & coffee roaster. Shooting 35mm on weekends.",
    location: "Lyon, France",
    website: null,
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_04",
    email: "kenji.sato@example.com",
    username: "kenjisato",
    name: "Kenji Sato",
    bio: "Minimalist architecture, mechanical keyboards, and late-night ramen.",
    location: "Tokyo, Japan",
    website: "https://kenji.jp",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_05",
    email: "elena.rossi@example.com",
    username: "elenarossi",
    name: "Elena Rossi",
    bio: "Frontend lead. CSS grid enthusiast. Trying to keep bundles small.",
    location: "Milan, Italy",
    website: null,
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_06",
    email: "marcus.cole@example.com",
    username: "marcuscole",
    name: "Marcus Cole",
    bio: "Indie founder. Shipping small tools every month.",
    location: "Austin, TX",
    website: "https://marcuscole.co",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_07",
    email: "noor.almansoor@example.com",
    username: "noor_a",
    name: "Noor Al-Mansoor",
    bio: "ML researcher exploring efficient inference and small language models.",
    location: "Dubai, UAE",
    website: null,
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_08",
    email: "liam.oconnor@example.com",
    username: "liamoc",
    name: "Liam O'Connor",
    bio: "Trail runner, open-source maintainer, and tea drinker.",
    location: "Dublin, Ireland",
    website: null,
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_09",
    email: "priya.nair@example.com",
    username: "priyanair",
    name: "Priya Nair",
    bio: "Data visualization & cartography. Making numbers readable.",
    location: "Mumbai, India",
    website: "https://priyanair.in",
    image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_10",
    email: "theo.berg@example.com",
    username: "theoberg",
    name: "Theo Berg",
    bio: "Sound designer & ambient synth tinkerer.",
    location: "Stockholm, Sweden",
    website: null,
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_11",
    email: "sofia.mendez@example.com",
    username: "sofiam",
    name: "Sofia Mendez",
    bio: "Urban sketching, ceramics, and quiet mornings.",
    location: "Barcelona, Spain",
    website: null,
    image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_12",
    email: "daniel.kim@example.com",
    username: "dankim",
    name: "Daniel Kim",
    bio: "Database internals & query planners. Yes, indexes matter.",
    location: "Seoul, South Korea",
    website: "https://dankim.io",
    image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_13",
    email: "hana.novak@example.com",
    username: "hananovak",
    name: "Hana Novak",
    bio: "Editorial illustrator and bookbinder.",
    location: "Prague, Czechia",
    website: null,
    image: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_14",
    email: "lucas.silva@example.com",
    username: "lucassilva",
    name: "Lucas Silva",
    bio: "Full-stack TypeScript. Obsessed with latency budgets.",
    location: "São Paulo, Brazil",
    website: null,
    image: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=256&h=256&fit=crop",
  },
  {
    clerkId: "seed_clerk_15",
    email: "zoe.parker@example.com",
    username: "zoeparker",
    name: "Zoe Parker",
    bio: "Documenting brutalist buildings and rainy city streets.",
    location: "London, UK",
    website: "https://zoeparker.co.uk",
    image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=256&h=256&fit=crop",
  },
];

const SEED_POSTS: Array<{
  username: string;
  content: string;
  image?: string;
  hoursAgo: number;
}> = [
  {
    username: "mayalin",
    content: "Removing half the borders in a dark UI instantly makes the content twice as readable. Surface contrast > outlines.",
    hoursAgo: 2,
  },
  {
    username: "claired",
    content: "Morning light hitting the studio table before the first espresso pull.",
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80",
    hoursAgo: 4,
  },
  {
    username: "arjunm",
    content: "Cut p99 query latency from 140ms to 11ms just by replacing an N+1 loop with a single composite index.",
    hoursAgo: 6,
  },
  {
    username: "kenjisato",
    content: "Rainy evening walk through Shibuya backstreets. Quietest hour of the day.",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80",
    hoursAgo: 9,
  },
  {
    username: "elenarossi",
    content: "Hot take: `grid-flow-dense` with 2-column featured cards is the cleanest way to build a bento feed without JavaScript masonry.",
    hoursAgo: 12,
  },
  {
    username: "marcuscole",
    content: "Shipped v0.4 of our CLI today. 3 users replied within ten minutes—best feeling in software.",
    hoursAgo: 15,
  },
  {
    username: "zoeparker",
    content: "Concrete geometry after a London downpour.",
    image: "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&q=80",
    hoursAgo: 18,
  },
  {
    username: "noor_a",
    content: "Small focused models running locally on laptop GPUs are getting shockingly capable for structured extraction.",
    hoursAgo: 21,
  },
  {
    username: "liamoc",
    content: "14km coastal trail run before work. Legs are heavy, head is clear.",
    image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&q=80",
    hoursAgo: 25,
  },
  {
    username: "priyanair",
    content: "Always use `tabular-nums` on live counters and stats. Nothing screams amateur like numbers jittering horizontally.",
    hoursAgo: 28,
  },
  {
    username: "theoberg",
    content: "Spent three hours dialing in a single tape-delay feedback loop. Zero regrets.",
    hoursAgo: 31,
  },
  {
    username: "sofiam",
    content: "Fresh stoneware glaze test straight out of the kiln.",
    image: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1200&q=80",
    hoursAgo: 35,
  },
  {
    username: "dankim",
    content: "If your `EXPLAIN ANALYZE` shows a sequential scan on a 10M-row table, stop and look at your `WHERE` clause.",
    hoursAgo: 39,
  },
  {
    username: "hananovak",
    content: "Pencil thumbnails always beat jumping straight into vector tools. Faster to throw away bad ideas.",
    hoursAgo: 42,
  },
  {
    username: "lucassilva",
    content: "Presigned S3 URLs + direct browser PUTs keep your Next.js server out of the file-upload critical path.",
    hoursAgo: 46,
  },
  {
    username: "mayalin",
    content: "Ease-in on UI entrances feels broken because it delays the exact millisecond the user is watching.",
    hoursAgo: 50,
  },
  {
    username: "claired",
    content: "Golden hour over the Rhone river.",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1200&q=80",
    hoursAgo: 55,
  },
  {
    username: "arjunm",
    content: "Nothing humbles you faster than debugging a race condition that only happens once every 40,000 requests.",
    hoursAgo: 60,
  },
  {
    username: "kenjisato",
    content: "Switched to 45g tactile switches and my wrists finally stopped complaining.",
    hoursAgo: 64,
  },
  {
    username: "elenarossi",
    content: "Keep UI transitions under 250ms. Anything slower starts feeling like the app is lagging.",
    hoursAgo: 68,
  },
  {
    username: "marcuscole",
    content: "Lesson from this week: talk to five churning users before writing a single line of new features.",
    hoursAgo: 72,
  },
  {
    username: "noor_a",
    content: "Eval suites are the real moat. Without reliable evals you're just vibing on prompt tweaks.",
    hoursAgo: 76,
  },
  {
    username: "zoeparker",
    content: "Night tram passing through wet cobblestones.",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80",
    hoursAgo: 80,
  },
  {
    username: "liamoc",
    content: "Reminder to drink water and step away from your monitor for five minutes.",
    hoursAgo: 84,
  },
  {
    username: "priyanair",
    content: "A good chart needs one clear takeaway, muted gridlines, and zero rainbow gradients.",
    hoursAgo: 88,
  },
  {
    username: "theoberg",
    content: "Late night modular patch notes.",
    image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200&q=80",
    hoursAgo: 92,
  },
  {
    username: "sofiam",
    content: "Sunday morning sketchbooks and black coffee.",
    hoursAgo: 96,
  },
  {
    username: "dankim",
    content: "Composite primary keys on join tables (`@@id([followerId, followingId])`) are underrated.",
    hoursAgo: 100,
  },
  {
    username: "hananovak",
    content: "Just finished binding a 120-page linen sketchbook from scratch.",
    hoursAgo: 105,
  },
  {
    username: "lucassilva",
    content: "Bun runs our entire test suite in under 300ms. Hard to go back after that.",
    hoursAgo: 110,
  },
  {
    username: "mayalin",
    content: "Desk setup refresh—kept only the monitor, keyboard, and a notebook.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80",
    hoursAgo: 116,
  },
  {
    username: "arjunm",
    content: "Idempotent migrations save lives at 2 AM.",
    hoursAgo: 122,
  },
  {
    username: "claired",
    content: "Always carry a spare roll of Portra 400.",
    hoursAgo: 128,
  },
  {
    username: "marcuscole",
    content: "Simple pricing, fast onboarding, zero popups. That's the whole growth playbook.",
    hoursAgo: 134,
  },
  {
    username: "elenarossi",
    content: "Prefer `prefers-reduced-motion` opacity fades over disabling transitions completely.",
    hoursAgo: 140,
  },
  {
    username: "kenjisato",
    content: "Midnight ramen spot near Shimokitazawa never misses.",
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1200&q=80",
    hoursAgo: 148,
  },
];

async function main() {
  const userByUsername = new Map<string, string>();

  for (const u of SEED_USERS) {
    const user = await prisma.user.upsert({
      where: { clerkId: u.clerkId },
      update: {
        name: u.name,
        bio: u.bio,
        location: u.location,
        website: u.website,
        image: u.image,
      },
      create: u,
    });
    userByUsername.set(u.username, user.id);
  }

  const existingSeedPosts = await prisma.post.count({
    where: {
      author: { clerkId: { startsWith: "seed_clerk_" } },
    },
  });

  if (existingSeedPosts === 0) {
    const now = Date.now();
    const createdPosts: Array<{ id: string; authorId: string }> = [];

    for (const p of SEED_POSTS) {
      const authorId = userByUsername.get(p.username);
      if (!authorId) continue;

      const created = await prisma.post.create({
        data: {
          authorId,
          content: p.content,
          image: p.image ?? null,
          createdAt: new Date(now - p.hoursAgo * 60 * 60 * 1000),
        },
        select: { id: true, authorId: true },
      });
      createdPosts.push(created);
    }

    const userIds = Array.from(userByUsername.values());

    // Add realistic follows
    const followPairs: Array<{ followerId: string; followingId: string }> = [];
    for (let i = 0; i < userIds.length; i++) {
      for (const offset of [1, 2, 4]) {
        const target = userIds[(i + offset) % userIds.length];
        if (target !== userIds[i]) {
          followPairs.push({ followerId: userIds[i], followingId: target });
        }
      }
    }
    await prisma.follows.createMany({
      data: followPairs,
      skipDuplicates: true,
    });

    // Add realistic likes
    const likePairs: Array<{ userId: string; postId: string }> = [];
    for (let i = 0; i < createdPosts.length; i++) {
      const post = createdPosts[i];
      for (const offset of [1, 3, 5]) {
        const liker = userIds[(i + offset) % userIds.length];
        if (liker !== post.authorId) {
          likePairs.push({ userId: liker, postId: post.id });
        }
      }
    }
    await prisma.like.createMany({
      data: likePairs,
      skipDuplicates: true,
    });

    // Add a few comments
    const sampleComments = [
      "Couldn't agree more.",
      "This looks super clean.",
      "Bookmarking this for later.",
      "Love the framing on this shot.",
      "Exact same experience here.",
      "That latency drop is huge.",
    ];
    for (let i = 0; i < 12 && i < createdPosts.length; i++) {
      const post = createdPosts[i];
      const commenterId = userIds[(i + 2) % userIds.length];
      if (commenterId !== post.authorId) {
        await prisma.comment.create({
          data: {
            postId: post.id,
            authorId: commenterId,
            content: sampleComments[i % sampleComments.length],
          },
        });
      }
    }

    console.log(
      `Seeded ${SEED_USERS.length} users, ${createdPosts.length} posts, ${followPairs.length} follows, and ${likePairs.length} likes.`
    );
  } else {
    console.log(
      `Seed users verified (${SEED_USERS.length}); ${existingSeedPosts} seed posts already exist.`
    );
  }
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
