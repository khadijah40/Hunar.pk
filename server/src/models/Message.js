const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      trim: true,
      required: [true, 'Message content is required'],
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    messageType: {
      type: String,
      enum: ['text', 'image'],
      default: 'text',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    flaggedForContact: {
      type: Boolean,
      default: false,
    },
    sanitizedContent: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// A message must belong to exactly one thread: an order OR a conversation.
messageSchema.pre('validate', function (next) {
  const hasOrder = this.order != null;
  const hasConversation = this.conversation != null;
  if (hasOrder === hasConversation) {
    return next(
      new Error('A message must belong to exactly one of: order, conversation')
    );
  }
  next();
});

messageSchema.index({ order: 1, createdAt: 1 });
messageSchema.index({ conversation: 1, createdAt: 1 });
messageSchema.index({ receiver: 1, isRead: 1 });
messageSchema.index({ flaggedForContact: 1 });

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
