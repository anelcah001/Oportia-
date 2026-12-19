import { handle } from "../../endpoints/discover_POST";

export const onRequestPost = ({ request }: { request: Request }) => handle(request);
