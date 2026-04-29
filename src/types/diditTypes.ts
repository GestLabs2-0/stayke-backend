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
