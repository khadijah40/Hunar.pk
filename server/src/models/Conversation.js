const mongoose = require('mongoose');

// A direct (pre-order) conversation between exactly two users — typically a
// customer and a vendor who haven't placed an order yet. Distinct from the
// order-scoped threads in Message (which carry an `order` ref). Each user pair
// has at most one conversation, so the "Message this vendor" button always
// resumes the same thread.
//
// `userA`/`userB` store the two participant ids in a canonical (lexicographic)
// order so the unique index treats [A,B] and [B,A] as the same conversation
// regardless of who started it.
const conversationSchema = new mongoose.Schema(
  {
    userA: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userB: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    initiator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.pre('save', function (next) {
  if (
    this.userA &&
    this.userB &&
    this.userA.toString() === this.userB.toString()
  ) {
    next(new Error('A conversation needs two different participants'));
    return;
  }
  next();
});

conversationSchema.index({ userA: 1, userB: 1 }, { unique: true });

const Conversation = mongoose.model('Conversation', conversationSchema);
module.exports = Conversation;
