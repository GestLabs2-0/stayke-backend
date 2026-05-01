export interface DiditCreateSessionResponse {
  callback: string;
  metadata: {
    account_id: string;
    user_type: string;
  };
  session_id: string;
  session_number: number;
  session_token: string;
  status: string;
  url: string;
  vendor_data: string;
  workflow_id: string;
}

export interface DiditWebhook {
  created_at: number;
  metadata: {
    account_id: string;
    user_type: string;
  };
  session_id: string;
  status:
    | "Abandoned"
    | "Approved"
    | "Awaiting User"
    | "Declined"
    | "Expired"
    | "In Progress"
    | "In Review"
    | "Kyc Expired"
    | "Not Started"
    | "Resubmitted";
  timestamp: number;
  vendor_data: string;
  webhook_type:
    | "activity.created"
    | "business.data.updated"
    | "business.status.updated"
    | "data.updated"
    | "status.updated"
    | "transaction.created"
    | "transaction.status.updated"
    | "user.data.updated"
    | "user.status.updated";
  workflow_id: string;
}
