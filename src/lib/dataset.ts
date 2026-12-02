import input from "../../data/service-usage.json";
import { normalize } from "./usage";

export const dataset = normalize(input);
