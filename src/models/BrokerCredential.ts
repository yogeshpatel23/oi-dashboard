import { Schema, models, model, Types } from "mongoose";

export interface IBrokerCredential {
  _id: string;
  userId: Types.ObjectId;
  broker: string; // e.g. "flattrade"
  clientId: string;
  apiKeyEnc: string; // encrypted
  apiSecretEnc: string; // encrypted
  redirectUri: string;
  tokenEnc?: string; // encrypted daily session token
  tokenGeneratedAt?: Date;
  tokenExpiresAt?: Date;
  updatedAt: Date;
  createdAt: Date;
}

const BrokerCredentialSchema = new Schema<IBrokerCredential>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    broker: { type: String, required: true, default: "fyers" },
    clientId: { type: String, required: true },
    apiKeyEnc: { type: String, required: true },
    apiSecretEnc: { type: String, required: true },
    redirectUri: { type: String, required: true },
    tokenEnc: { type: String },
    tokenGeneratedAt: { type: Date },
    tokenExpiresAt: { type: Date },
  },
  { timestamps: true },
);

// one credential set per user per broker
BrokerCredentialSchema.index({ userId: 1, broker: 1 }, { unique: true });

export default models.BrokerCredential ||
  model<IBrokerCredential>("BrokerCredential", BrokerCredentialSchema);
