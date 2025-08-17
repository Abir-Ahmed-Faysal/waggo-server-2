require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");

const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_KEY}@app.759oy5v.mongodb.net/?retryWrites=true&w=majority&appName=app`;
const client = new MongoClient(uri);

async function run() {
  try {
    const database = client.db("waggo");
    const donationCampaignCollection = database.collection("donation");

    app.get("/userTotalDonation", async (req, res) => {
      try {
        const email = req.query.email;
        const now = new Date();
        const collection = await donationCampaignCollection.find().toArray();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const startOfNextMonth = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          1
        );

        const result = await donationCampaignCollection
          .aggregate([
            { $unwind: "$donner" },
            {
              $addFields: {
                createdAtDate: { $toDate: "$donner.createdAt" },
              },
            },
            {
              $match: {
                "donner.email": email,
                createdAtDate: { $gte: startOfYear, $lt: startOfNextMonth },
              },
            },
            {
              $group: {
                _id: { month: { $month: "$createdAtDate" } },
                totalAmount: { $sum: "$donner.amount" },
              },
            },
            { $sort: { "_id.month": 1 } },
          ])
          .toArray();

        const months = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];

        const formatted = [collection];
        for (let i = 0; i <= now.getMonth(); i++) {
          const monthData = result.find((r) => r._id.month === i + 1);
          formatted.push({
            month: months[i],
            total: monthData ? monthData.totalAmount : 0,
          });
        }

        res.json(formatted);
      } catch (error) {
        console.error(error);
        res.status(500).send("Error fetching user donation data");
      }
    });
  } catch (err) {
    console.dir(err);
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
