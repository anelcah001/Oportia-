import { handle } from "../../endpoints/enrich_POST";
import { secureApiResponse } from "../../helpers/secureApiResponse";

export const onRequestPost = async ({ request }: { request: Request }) =>
  secureApiResponse(await handle(request));
