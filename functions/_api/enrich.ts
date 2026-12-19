import { handle } from "../../endpoints/enrich_POST";

export const onRequestPost = ({ request }: { request: Request }) => handle(request);
