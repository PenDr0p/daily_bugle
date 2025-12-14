db = db.getSiblingDB('DailyBugle');

db.ads.insertMany([
  {
    title: "Stark Industries",
    imgUrl: "/images/jeff.png",
    targetUrl: "https://engineering.virginia.edu/faculty/derrick-stone",
    impressions: 0,
    clicks: 0,
    createdAt: new Date()
  },
  {
    title: "Oscorp",
    imgUrl: "/images/spiderman1.jpg",
    targetUrl: "https://engineering.virginia.edu/faculty/mark-sherriff",
    impressions: 0,
    clicks: 0,
    createdAt: new Date()
  }
]);

print("Ads seeded successfully!");