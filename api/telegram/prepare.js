import { handleWebRequest, prepareHandler } from "./publish.js";
export async function POST(request, context) {
    return handleWebRequest(request, context, prepareHandler);
}
