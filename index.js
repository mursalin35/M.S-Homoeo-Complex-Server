const express = require("express");
const cors = require("cors");
const app = express();
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

const port = process.env.PORT || 5000;

// middleware
app.use(express.json());
app.use(cors());

// MongoDB connection
const uri = process.env.URI; // MongoDB connection string
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // await client.connect();

    const db = client.db("HomoeoDB");
    const productCollection = db.collection("products"); // Products collection

    console.log("Connected to MongoDB successfully!");

    // ---------------- API ROUTES ----------------

    // Health check
    app.get("/", (req, res) => {
      res.send("M.S Homoeo Complex API is running");
    });

    // GET all products with Search & Filter
    app.get("/products", async (req, res) => {
      try {
        const { search, sort } = req.query;
        let query = {};
        let options = {};

        // Search by title
        if (search) {
          query.title = { $regex: search, $options: "i" };
        }

        // Filter / Sort by price
        if (sort === "low-high") {
          options.sort = { price: 1 };
        } else if (sort === "high-low") {
          options.sort = { price: -1 };
        }

        const products = await productCollection.find(query, options).toArray();

        res.json(products);
      } catch (err) {
        res.status(500).json({
          message: "Failed to fetch products",
          error: err,
        });
      }
    });

    // GET single product by id
    app.get("/products/:id", async (req, res) => {
      const { id } = req.params;
      try {
        const product = await productCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!product)
          return res.status(404).json({ message: "Product not found" });
        res.json(product);
      } catch (err) {
        res
          .status(500)
          .json({ message: "Failed to fetch product", error: err });
      }
    });

    // POST add new product (Protected in frontend)
    app.post("/add-product", async (req, res) => {
      const product = req.body; // { title, shortDesc, fullDesc, price, priority, imageUrl, ... }
      if (!product.title || !product.price) {
        return res
          .status(400)
          .json({ message: "Title and Price are required" });
      }

      try {
        const result = await productCollection.insertOne(product);
        res
          .status(201)
          .json({
            message: "Product added successfully",
            productId: result.insertedId,
          });
      } catch (err) {
        res.status(500).json({ message: "Failed to add product", error: err });
      }
    });

    // DELETE a product by id (Protected in frontend)
    app.delete("/products/:id", async (req, res) => {
      const { id } = req.params;
      try {
        const result = await productCollection.deleteOne({
          _id: new ObjectId(id),
        });
        if (result.deletedCount === 0)
          return res.status(404).json({ message: "Product not found" });
        res.json({ message: "Product deleted successfully" });
      } catch (err) {
        res
          .status(500)
          .json({ message: "Failed to delete product", error: err });
      }
    });

    // ------------------------------------------------
  } finally {
    // await client.close(); // Optional: Keep connection alive
  }
}

run().catch(console.dir);

// Start server
app.listen(port, () => {
  console.log(`M.S Homoeo Complex API listening on port ${port}`);
});
