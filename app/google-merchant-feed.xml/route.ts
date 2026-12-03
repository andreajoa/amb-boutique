import { merchantFeedResponse } from "../merchant-feed";

export const revalidate = 3600;

export function GET() {
  return merchantFeedResponse("US");
}
