const mongoose = require("mongoose");

const collegeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["Private", "Government", "New-Gen", "New Gen"],
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    affiliated_to: {
      type: String,
      trim: true,
      default: "",
    },
    established: {
      type: Number,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    common: {
      type: String,
      default: "",
      trim: true,
    },
    abbreviation: {
      type: String,
      default: "",
      trim: true,
    },
    website: {
      type: String,
      default: "",
      trim: true,
    },
    convertedYear: {
      type: Number,
      default: null,
    },
    tier: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

// Create indexes for faster querying
collegeSchema.index({ city: 1 });
collegeSchema.index({ state: 1 });
collegeSchema.index({ type: 1 });
collegeSchema.index({ abbreviation: 1 });
collegeSchema.index({ tier: 1 });

module.exports = mongoose.model("College", collegeSchema);
