import Link from "next/link";
import {units, type Plan} from "@/lib/plans";
import {labels} from "@/lib/plan-labels";
import {price, hours, featured} from "@/lib/plan-display";
import type {Locale} from "@/lib/i18n/types";

type Props = {
  offers: Plan[];
  lang: Locale;
  branches: {id:string; name:string}[];
};

export function PlanCards({offers, lang, branches}:Props) {
  const words = labels[lang];
  const highlight = offers.findIndex(plan => featured(plan.name));
  return <div className="club-prices">
    {offers.map((plan, index) => {
      const locations = branches.filter(branch => plan.branches.includes(branch.id));
      const action = lang === "en" ? "Choose " + plan.name : plan.name + (lang === "am" ? " ይምረጡ" : " filadhu");
      return <article key={plan.id} data-dark={index === (highlight < 0 ? 1 : highlight)}>
        <small role="heading" aria-level={2}>{plan.name}</small>
        <h3>{price(plan.santim)}</h3>
        <p>{plan.amount} {words[7+units.indexOf(plan.unit)]} {plan.unit==="visits" && " · "+words[34]}</p>
        {locations.length>0 && <p>{locations.map(b=>b.name).join(", ")}</p>}
        <p>{hours(plan,lang)}</p>
        <p>{words[16]} · {plan.daily??words[17]}</p>
        <Link href={"/plans?pay="+encodeURIComponent(plan.id)}>{action}</Link>
      </article>;
    })}
  </div>;
}
