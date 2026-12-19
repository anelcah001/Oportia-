import { handle } from "../../endpoints/discover_POST";
import { secureApiResponse } from "../../helpers/secureApiResponse";

export const onRequestPost = async ({ request }: { request: Request }) =>
  secureApiResponse(await handle(request));
