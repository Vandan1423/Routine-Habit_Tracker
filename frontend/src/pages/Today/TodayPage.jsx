import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import AmountDialog from "./AmountDialog";
import FirstDay from "./FirstDay";
import RowMenu from "./RowMenu";
import DaySnapshot from "./DaySnapshot";
import TodayTodos from "./TodayTodos";
import useDayFolds from "./useDayFolds";
import {
    DayBlock,
    DayRecap,
    DaySkeleton,
    DayTotal,
} from "../../components/day";
import { ItemEditor, NewItemMenu, PauseDialog } from "../../components/plan";
import Page from "../../components/shell/Page";
import { Button, ConfirmDialog, Dialog, EmptyState, ErrorState, Skeleton } from "../../components/ui";
import useFetched from "../../hooks/useFetched";
import useAuth from "../../hooks/useAuth";
import useLastValue from "../../hooks/useLastValue";
import useListKeys from "../../hooks/useListKeys";
import useNow from "../../hooks/useNow";
import usePlan from "../../hooks/usePlan";
import useRemembered from "../../hooks/useRemembered";
import useToday from "../../hooks/useToday";
import useTodos from "../../hooks/useTodos";
import { addDays, firstDayOf, formatDayTitle, isDay, isMonth, lastDayOf, localDay, monthOf, weekOf } from "../../lib/dates";
import { buildDay, minutesOf, stepQuantity } from "../../lib/day";
import {
    NEW_DAY_WORDS,
    owedWords,
    reopenWords,
    tomorrowWords,
} from "../../lib/dayMessage";
import { sumDays } from "../../lib/history";
import historyService from "../../services/historyService";
import { TRASH_PATH } from "../../lib/places";
import { buildRecap, recapWindow } from "../../lib/recap";
import { KEYS } from "../../lib/shortcuts";
import { addStarters, startersFailedWords } from "../../lib/starters";
import { toast } from "../../lib/toast";
import styles from "./TodayPage.module.css";

const ScheduleManager = lazy(() => import("../Plan/ScheduleManager"));
const WeekPanel = lazy(() => import("../Week/WeekPanel"));
const MonthPanel = lazy(() => import("../History/MonthPanel"));

// After midnight by this device's clock the new day is asked for at once, and again in case the server's clock is a little behind
const NEW_DAY_RETRIES_MS = [15 * 1000, 60 * 1000];
// A day that changes this soon after midnight changed while the screen was being looked at
const JUST_AFTER_MIDNIGHT_MINUTES = 10;

const NOTHING_REMEMBERED = {};

// Nothing is planned at all, as far as this screen can tell: no habits, nothing today, and no day on record
const looksNew = ({ habits, week }, day) =>
    day.total === 0 &&
    habits.length === 0 &&
    !week.some((summary) => (summary.totalRoutines ?? 0) + (summary.totalHabits ?? 0) > 0);

/**
 * What was moved to Trash today while it was still due. The day's list no longer shows it, but tonight
 * still counts it, so the screen says so plainly and points to where it can be recovered.
 * owed: from useToday()
 */
const OwedNote = ({ owed }) =>
    owed.length > 0 && (
        <p className={styles.owed}>
            {owedWords(owed)}{" "}
            <Link to={TRASH_PATH} className={styles.textLink}>
                Open Trash
            </Link>
        </p>
    );

// Un-ticking this would lose something a second tick cannot bring back: it was done in time, and its time has passed
const reopeningCosts = (item) => item.kind === "routine" && item.done && !item.late && item.overdue;

/**
 * The day's list and everything said about it, once the day has arrived.
 * Mounted only then, so what it remembers about the day starts from the day as it loaded.
 */
const TodayList = ({
    today,
    day,
    now,
    recap,
    onDismissRecap,
    memory,
    setMemory,
    onCheck,
    onStep,
    onEdit,
    onSetAmount,
    onPause,
}) => {
    const { date, bonus, owed, tomorrow, ensureTomorrow } = today;
    // A one-off task is moved or deleted, not paused
    const repeats = (item) =>
        item.kind === "habit" || Boolean(today.routines.find((entry) => entry._id === item.id)?.isRecurring);
    const { isFolded, fold } = useDayFolds(day, date, memory, setMemory);

    // The rows from the keyboard. Ticking and stepping press the row's own controls, so they do exactly what a click does.
    const press = (selector) => (key, row) => {
        const control = row.querySelector(selector);
        if (!control) return false;
        control.click();
        return true;
    };
    const stepUp = press('[data-step="1"]:not(:disabled)');

    useListKeys({
        [KEYS.toggle]: press('input[type="checkbox"]'),
        [KEYS.more]: stepUp,
        // The same key without Shift, which is how "+" is usually reached
        "=": stepUp,
        [KEYS.less]: press('[data-step="-1"]:not(:disabled)'),
        [KEYS.edit]: (key, row) => {
            const item = day.items.find((entry) => entry.key === key);
            // A to-do is reworded in its own row
            if (!item) return press("[data-edit]")(key, row);
            if (item.saving) return false;
            onEdit(item);
            return true;
        },
    });

    // A finished day closes by saying where the next one starts
    useEffect(() => {
        if (day.sealed) ensureTomorrow();
    }, [day.sealed, ensureTomorrow]);

    return (
        <div className={styles.todayGrid}>
            <div className={styles.schedule}>
                {day.blocks.map((block) => (
                    <DayBlock
                        key={block.id}
                        block={block}
                        next={day.next}
                        now={now}
                        folded={isFolded(block)}
                        onFold={fold}
                        onCheck={onCheck}
                        onStep={onStep}
                        // One still on its way to the server has nothing to open yet
                        renderMenu={(item) =>
                            item.saving ? null : (
                                <RowMenu
                                    item={item}
                                    onEdit={onEdit}
                                    onSetAmount={onSetAmount}
                                    onPause={repeats(item) ? onPause : undefined}
                                />
                            )
                        }
                    />
                ))}
                <OwedNote owed={owed} />
                <DayTotal
                    earned={day.earned}
                    bonus={bonus}
                    note={day.sealed && owed.length === 0 ? tomorrowWords(tomorrow) : ""}
                />
            </div>
            <aside className={styles.aside}>
                <TodayTodos now={now} />
                <DayRecap recap={recap} onDismiss={onDismissRecap} />
            </aside>
        </div>
    );
};

/**
 * Today: the day as one list, in the order it is lived, with how it is going drawn above it.
 * The data and the changes come from TodayContext; lib/day.js turns the lists into the day,
 * and lib/recap.js summarises the days that closed.
 */
const TodayPage = () => {
    const { period = "today", when } = useParams();
    const today = useToday();
    const { status, date, routines, habits, week, streak, pending } = today;
    const { ensure, retry, refresh, subscribe } = today;
    const { setRoutineDone, setHabitQuantity, stepHabit } = today;
    const { createItem } = usePlan();
    const { ensure: ensureTodos } = useTodos();
    const { user } = useAuth();
    const now = useNow();

    // What this browser remembers about Today for this account: the recap it has shown, blocks folded
    const account = user?._id ?? user?.id ?? user?.email ?? "account";
    const [memory, setMemory] = useRemembered(`today.${account}`, NOTHING_REMEMBERED);

    const [managing, setManaging] = useState(false);
    const [reopening, setReopening] = useState(null);
    // The form a routine or a habit is made or changed in, and the question of a counted habit's amount
    const [editing, setEditing] = useState(null);
    const [pausing, setPausing] = useState(null);
    const [counting, setCounting] = useState(null);
    // A new account's first routines and habits are being saved
    const [starting, setStarting] = useState(false);
    // The question stays worded while its dialog closes
    const asked = useLastValue(reopening);
    const question = asked ? reopenWords(asked) : null;

    useEffect(() => {
        ensure();
        ensureTodos();
    }, [ensure, ensureTodos]);

    const day = useMemo(
        () => buildDay({ routines, habits, now, pending }),
        [routines, habits, now, pending],
    );
    const fresh = status === "ready" && looksNew(today, day);
    // Keep the starter list out of the way until someone asks for suggestions.
    // While they are being saved the offer stays, though the day is no longer empty: the list is shown whole.
    const offering = (fresh && memory.starters === "offered") || starting;

    // The mini charts, the large ring and the calendar share one set of figures.
    // Closed days come from history. Today always comes from the live checklist.
    const current = date ?? localDay(now);
    const month = period === "month" && (isDay(when) || isMonth(when)) && monthOf(when) <= monthOf(current)
        ? monthOf(when) : monthOf(current);
    const start = weekOf(period === "week" && isDay(when) ? when : current)[0];
    const end = addDays(start, 6);
    const monthData = useFetched(date ? `days:${account}:${month}` : null, () =>
        historyService.getDays(firstDayOf(month), lastDayOf(month)),
    );
    const readWeek = period === "week" && start < current;
    const until = end < current ? end : addDays(current, -1);
    const weekData = useFetched(date && readWeek ? `days:${account}:${start}:${until}` : null, () =>
        historyService.getDays(start, until),
    );
    const weekDays = weekData.data?.days ?? week;
    const monthDays = monthData.data?.days ?? [];
    const isWeek = period === "week";
    const isToday = period === "today";
    const from = isWeek ? start : firstDayOf(month);
    const to = isWeek ? end : lastDayOf(month);
    const totals = sumDays((isWeek ? weekDays : monthDays).filter((d) => d.date >= from && d.date <= to && d.date < current));
    if (current >= from && current <= to) {
        totals.done += day.done;
        totals.total += day.total;
        totals.gained += day.earned;
        if (day.sealed) totals.perfect += 1;
    }

    // ── The recap of the days that have closed, until it is put away ──
    const recapFrame = date ? recapWindow(memory.recap, date) : null;
    const recap = recapFrame && !recapFrame.dismissed ? buildRecap(today.recap, recapFrame) : null;
    const recapNeedsNoting = Boolean(recapFrame) && memory.recap?.day !== recapFrame.day;

    // Remembered the first time it is shown on a day, so tomorrow's reports only what closes after this
    useEffect(() => {
        if (recapNeedsNoting) {
            setMemory((current) => ({ ...current, recap: recapWindow(current.recap, date) }));
        }
    }, [recapNeedsNoting, date, setMemory]);

    const dismissRecap = () =>
        setMemory((current) => ({
            ...current,
            recap: { ...recapWindow(current.recap, date), dismissed: true },
        }));

    // ── What follows from a change, once the server has accepted it, is the shell's to say: the toast
    //    for something completed, a level reached, a run reaching a milestone (see DayNotices). Only the
    //    word about a new day is this screen's. ──
    useEffect(
        () =>
            subscribe((event) => {
                if (event.type !== "day") return;

                if (!document.hidden && minutesOf(new Date()) < JUST_AFTER_MIDNIGHT_MINUTES) {
                    toast(NEW_DAY_WORDS, { id: "today-new-day" });
                }
            }),
        [subscribe],
    );

    // ── Midnight going by while the screen is open ──
    const deviceDay = localDay(now);
    const dayOnScreen = useRef(deviceDay);

    useEffect(() => {
        if (dayOnScreen.current === deviceDay) return undefined;
        dayOnScreen.current = deviceDay;

        refresh();
        const timers = NEW_DAY_RETRIES_MS.map((delay) => setTimeout(refresh, delay));
        return () => timers.forEach(clearTimeout);
    }, [deviceDay, refresh]);

    if (!["today", "week", "month"].includes(period) || (isToday && when)) {
        return <Navigate to="/today" replace />;
    }

    if (status === "error") {
        return <Page><ErrorState title="Dashboard didn’t load" onRetry={retry} /></Page>;
    }

    if (status !== "ready") {
        return (
            <Page>
                <p className="visually-hidden" role="status">
                    Loading today
                </p>
                <DaySkeleton />
            </Page>
        );
    }

    const check = (item, checked) => {
        if (item.kind === "routine") {
            setRoutineDone(item.id, checked);
        } else if (item.counted) {
            // Ticking fills in whatever is left; un-ticking takes one step back off the target
            setHabitQuantity(item.id, checked ? item.target : stepQuantity(item.target, item.target, -1));
        } else {
            setHabitQuantity(item.id, checked ? 1 : 0);
        }
    };

    // The one un-tick that is asked about first
    const onCheck = (item, checked) => {
        if (!checked && reopeningCosts(item)) {
            setReopening(item);
        } else {
            check(item, checked);
        }
    };

    const onStep = (item, direction) => stepHabit(item.id, direction);

    // The form works on the item as the API sent it, not on its row
    const onEdit = (item) => {
        const source = (item.kind === "routine" ? routines : habits).find((entry) => entry._id === item.id);
        if (source) setEditing({ kind: item.kind, item: source });
    };
    const onPause = (item) => {
        const source = (item.kind === "routine" ? routines : habits).find((entry) => entry._id === item.id);
        if (source) setPausing({ kind: item.kind, item: source });
    };
    const editor = (
        <>
            <ItemEditor request={editing} onClose={() => setEditing(null)} />
            <PauseDialog request={pausing} onClose={() => setPausing(null)} />
        </>
    );

    /**
     * Saves the starters a new account chose.
     * inPlace: the offer is on screen and waits there until all of them have been tried. Without it they
     *          are added to the list that is already showing (a second try for the ones that failed).
     */
    const startSuggestions = async (starters, { inPlace = true } = {}) => {
        if (inPlace) setStarting(true);
        const { made, failed } = await addStarters(starters, createItem);

        if (inPlace) {
            setStarting(false);
            // The list takes the offer's place, and starts from its top
            if (made > 0) {
                setStarters("skipped");
                window.scrollTo({ top: 0 });
            }
        }
        if (failed.length > 0) {
            const words = startersFailedWords(made, failed.length);

            toast.error(words.message, {
                id: "today-starters",
                detail: words.detail,
                action: { label: "Try again", onClick: () => startSuggestions(failed, { inPlace: made === 0 && inPlace }) },
            });
        }
    };

    const setStarters = (answer) => setMemory((current) => ({ ...current, starters: answer }));

    const loading = <Skeleton variant="text" width="60%" />;
    let content;
    if (isWeek) {
        content = <WeekPanel summaries={weekData} />;
    } else if (!isToday) {
        content = <MonthPanel month={month} today={date} history={monthData} live={day} />;
    } else if (offering) {
        content = (
            <FirstDay
                now={now}
                busy={starting}
                onStart={startSuggestions}
                onSkip={() => setStarters("skipped")}
            />
        );
    } else if (!day.total) {
        content = (
            <>
                <EmptyState
                    className={styles.state}
                    title={fresh ? "Add your first routine or habit" : "Nothing scheduled today"}
                    actions={
                        <Button onClick={() => setEditing({ kind: "routine", once: !fresh })}>
                            {fresh ? "Add a routine" : "Add a task"}
                        </Button>
                    }
                >
                    {fresh && (
                        <button className={styles.textButton} type="button" onClick={() => setStarters("offered")}>
                            Browse suggestions
                        </button>
                    )}
                </EmptyState>
                <OwedNote owed={today.owed} />
                <DayRecap recap={recap} onDismiss={dismissRecap} />
                {!fresh && <TodayTodos now={now} />}
            </>
        );
    } else {
        content = (
            <TodayList
                today={today}
                day={day}
                now={now}
                recap={recap}
                onDismissRecap={dismissRecap}
                memory={memory}
                setMemory={setMemory}
                onCheck={onCheck}
                onStep={onStep}
                onEdit={onEdit}
                onSetAmount={setCounting}
                onPause={onPause}
            />
        );
    }

    return (
        <Page>
            <div className={styles.dashboard}>
                <header className={styles.header}>
                    <div>
                        <p>{formatDayTitle(date)}</p>
                        <h1>Dashboard</h1>
                    </div>
                    <div className={styles.actions}>
                        <Button onClick={() => setManaging(true)}>Manage</Button>
                        <NewItemMenu onNew={setEditing} />
                    </div>
                </header>
                <DaySnapshot
                    date={date}
                    day={day}
                    streak={streak}
                    period={period}
                    start={start}
                    month={month}
                    weekDays={weekDays}
                    monthDays={monthDays}
                    totals={isToday ? day : totals}
                    ready={isToday || (isWeek ? !readWeek || weekData.status === "ready" : monthData.status === "ready")}
                />
                <Suspense fallback={loading}>{content}</Suspense>
            </div>
            <Dialog title="Manage schedule" open={managing} onOpenChange={setManaging} size="lg">
                <Suspense fallback={loading}><ScheduleManager /></Suspense>
            </Dialog>
            {editor}
            <AmountDialog
                item={counting}
                onSave={(item, amount) => setHabitQuantity(item.id, amount)}
                onClose={() => setCounting(null)}
            />
            <ConfirmDialog
                open={Boolean(reopening)}
                onOpenChange={(open) => {
                    if (!open) setReopening(null);
                }}
                title={question?.title}
                description={question?.description}
                confirmLabel={question?.confirm}
                cancelLabel={question?.cancel}
                onConfirm={() => check(reopening, false)}
            />
        </Page>
    );
};

export default TodayPage;
