import { useState } from "react";
import ItemRanks from "./ItemRanks";
import Ledger from "./Ledger";
import MonthRows from "./MonthRows";
import WeekRows from "./WeekRows";
import { ErrorState, Skeleton } from "../../components/ui";
import useAuth from "../../hooks/useAuth";
import useFetched from "../../hooks/useFetched";
import { buildInsights, insightRange, itemRange, rankItems } from "../../lib/insights";
import { firstDayOfWeek } from "../../lib/week";
import historyService from "../../services/historyService";
import styles from "./InsightsPage.module.css";

// Don't load comparisons or the XP ledger until requested.
const Trends = ({ today, live, account }) => {
    const range = insightRange(today);
    const days = useFetched(`days:${account}:${range.from}:${range.to}`, () =>
        historyService.getDays(range.from, range.to),
    );
    const span = itemRange(today);
    const items = useFetched(`items:${account}:${span.from}:${span.to}`, () =>
        historyService.getItems(span.from, span.to),
    );
    const firstDay = firstDayOfWeek();
    if (days.status === "loading") return <Skeleton variant="text" width="60%" />;
    if (days.status === "error") return <ErrorState title="Trends didn’t load" onRetry={days.retry} />;
    const { weeks, months } = buildInsights({ days: days.data.days, since: days.data.since, today, live, firstDay });

    return (
        <>
            {weeks.length ? <WeekRows weeks={weeks} today={today} firstDay={firstDay} /> : <p>No completed days yet.</p>}
            {months.length > 1 && <MonthRows months={months} today={today} />}
            <ItemRanks ranks={rankItems(items.data?.items)} status={items.status} onRetry={items.retry} />
        </>
    );
};

const ProgressDetails = ({ today, live }) => {
    const { user, levelInfo, levelLoaded } = useAuth();
    const account = user?._id ?? user?.id ?? user?.email ?? "account";
    const [trends, setTrends] = useState(false);
    const [ledger, setLedger] = useState(false);
    return (
        <div className={styles.details}>
            <details onToggle={(event) => setTrends(event.currentTarget.open)}>
                <summary>Progress trends</summary>
                {trends && <Trends today={today} live={live} account={account} />}
            </details>
            <details onToggle={(event) => setLedger(event.currentTarget.open)}>
                <summary>XP history</summary>
                {ledger && <Ledger account={account} today={today} totalXp={levelLoaded ? levelInfo.totalXp : null} />}
            </details>
        </div>
    );
};

export default ProgressDetails;
