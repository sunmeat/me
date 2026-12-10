import { collectEdition } from "./digest-publisher.js";
import { formatWeekly } from "./weekly-formatter.js";

export async function prepareWeekly(context) {
    const result = await collectEdition(context);
    return { ...result, prepared: formatWeekly(result.chosen, context.edition) };
}
