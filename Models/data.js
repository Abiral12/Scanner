const mongoose = require('mongoose');
const { type } = require('os');
const Schema = mongoose.Schema;

const imageSchema = new Schema({
  data: Buffer,
  contentType: String,
  originalName: String
});


const dataSchema = new Schema({
  images: [imageSchema],
  rawText: {
    type: String,
    required: true
  },
  aiData: {
    name: {
      type: String,
      required: true
    },
    expDate: {
      type: Date,
      required: false
    },
    mfgDate: {
      type: Date,
      required: false
    },
    batchNumber: {
      type: String,
      default: null
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }


});

module.exports = mongoose.model('Data', dataSchema);
