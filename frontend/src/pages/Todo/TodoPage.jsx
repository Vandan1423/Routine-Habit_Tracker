import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import ListDialog from "./ListDialog";
import TodoLists from "./TodoLists";
import TodoSkeleton from "./TodoSkeleton";
import { listPath, TODO_PATH } from "./todoPaths";
import { DayLayout } from "../../components/day";
import Page from "../../components/shell/Page";
import { TodoAdd, TodoPlanDialog, TodoRow } from "../../components/todo";
import { Button, ErrorState, IconButton, Menu, ProgressBar, SectionHeader } from "../../components/ui";
import useListKeys, { focusRow } from "../../hooks/useListKeys";
import useToday from "../../hooks/useToday";
import useTodos from "../../hooks/useTodos";
import { localDay } from "../../lib/dates";
import { KEYS } from "../../lib/shortcuts";
import { rowKeyOf } from "../../lib/drafts";
import { layoutList, pickList, rowKey } from "../../lib/todos";
import { listWords, plannedWords } from "../../lib/todoWords";
import styles from "./TodoPage.module.css";

/**
 * To-do: quick lists of things to get done once. The general list is always there; any number of named
 * ones can be kept beside it. A to-do has no day, earns no XP and costs none: it is only not forgotten.
 * The lists come from TodoContext, which Today's own section reads as well; lib/todos.js lays them out.
 */
const TodoPage = () => {
    const { listId: asked } = useParams();
    const navigate = useNavigate();
    const todos = useTodos();
    const { status, lists, ensure, retry, listIdNow } = todos;
    const { addTodo, setDone, renameTodo, moveTodo, deleteTodo, clearDone, addList, renameList, deleteList } = todos;
    // A list made a moment ago is at the address of the id it had then, until the server's id is known
    const listId = asked && listIdNow(asked);

    // The form a list is named in, and the one a to-do is planned for a day in
    const [naming, setNaming] = useState(null);
    const [planning, setPlanning] = useState(null);
    const { date } = useToday();
    const today = date ?? localDay();

    useEffect(() => {
        ensure();
    }, [ensure]);

    // The server has given the list its id: the address follows, and the page stays as it is
    useEffect(() => {
        if (asked && asked !== listId) navigate(`${TODO_PATH}/${listId}`, { replace: true });
    }, [asked, listId, navigate]);

    const list = useMemo(() => pickList(lists, listId), [lists, listId]);
    const layout = useMemo(() => layoutList(list), [list]);

    // The rows from the keyboard. Ticking presses the row's own check, so it does exactly what a click does.
    const todoOf = (key) => list?.todos.find((todo) => `todo:${todo._id}` === key);
    useListKeys(
        {
            [KEYS.toggle]: (key, row) => {
                row.querySelector('input[type="checkbox"]')?.click();
                return true;
            },
            [KEYS.edit]: (key, row) => {
                row.querySelector("[data-edit]")?.click();
                return true;
            },
            [KEYS.remove]: (key, row, neighbour) => {
                const todo = todoOf(key);
                if (!todo) return false;
                // The row is about to go: the keyboard moves on to the one beside it
                focusRow(neighbour);
                deleteTodo(todo);
                return true;
            },
        },
        status === "ready",
    );

    if (status === "error") {
        return (
            <Page>
                <DayLayout>
                    <header className={styles.header}>
                        <div className={styles.text}>
                            <p className={styles.eyebrow}>&nbsp;</p>
                            <h1 className={styles.title}>To-do</h1>
                        </div>
                    </header>
                    <ErrorState className={styles.state} title="The lists didn’t load" onRetry={() => retry()} />
                </DayLayout>
            </Page>
        );
    }

    if (status !== "ready" || !list) {
        return (
            <Page>
                <p className="visually-hidden" role="status">
                    Loading the lists
                </p>
                <TodoSkeleton />
            </Page>
        );
    }

    // An address that names a list which is no longer there leads to the general one
    if (listId && list._id !== listId) {
        return <Navigate to={TODO_PATH} replace />;
    }
    // Neither waits for the server: the form closes on a list that is already there
    const saveList = (name, existing) => {
        if (existing) {
            renameList(existing, name);
        } else {
            navigate(listPath(addList(name)));
        }
    };

    const removeList = async () => {
        if (await deleteList(list)) navigate(TODO_PATH);
    };

    const rowProps = { lists, onCheck: setDone, onRename: renameTodo, onMove: moveTodo, onDelete: deleteTodo };
    // A planned one says its day (in the colour of something late once that day has passed undone),
    // and any one can be planned for a day
    const rowOf = (todo) => (
        <TodoRow
            key={rowKey(todo)}
            todo={todo}
            {...rowProps}
            meta={plannedWords(todo, today)}
            metaTone={todo.date && todo.date < today && !todo.done ? "late" : undefined}
            actions={[
                {
                    label: todo.date ? "Change its day…" : "Plan for a day…",
                    icon: "calendar",
                    onSelect: () => setPlanning({ todo }),
                },
            ]}
        />
    );
    const picker = (shape) => <TodoLists layout={shape} lists={lists} onNew={() => setNaming({})} />;

    return (
        <Page>
            <DayLayout aside={<div className={styles.beside}>{picker("column")}</div>}>
                <header className={styles.header}>
                    <div className={styles.text}>
                        <p className={styles.eyebrow}>{listWords(layout)}</p>
                        <h1 className={styles.title}>{layout.label}</h1>
                    </div>
                    {!list.isDefault && (
                        <div className={styles.actions}>
                            <Menu
                                align="end"
                                trigger={<IconButton icon="more" label={`Options for the list ${layout.label}`} />}
                            >
                                <Menu.Item icon="edit" onSelect={() => setNaming({ list })}>
                                    Rename
                                </Menu.Item>
                                <Menu.Separator />
                                <Menu.Item icon="trash" tone="danger" onSelect={removeList}>
                                    Delete list
                                </Menu.Item>
                            </Menu>
                        </div>
                    )}
                </header>
                {layout.total > 0 && (
                    <div className={styles.progress} aria-label={`${layout.done.length} of ${layout.total} complete`}>
                        <ProgressBar size="md" value={layout.done.length} max={layout.total} />
                        <b>{Math.round(100 * layout.done.length / layout.total)}%</b>
                    </div>
                )}
                <div className={styles.above}>{picker("row")}</div>

                {/* Keyed by the list: another list is another set of rows, not rows coming and going */}
                <div key={rowKeyOf(list._id)}>
                    {/* The line to write on comes last, where the next to-do will land */}
                    <div className={styles.rows}>
                        <ul>
                            <AnimatePresence initial={false}>
                                {layout.open.map(rowOf)}
                            </AnimatePresence>
                        </ul>
                        <TodoAdd onAdd={(title) => addTodo(title, list._id)} label={`Add a to-do to ${layout.label}`} />
                    </div>

                    {layout.total === 0 && (
                        <p className={styles.empty}>
                            Press Enter or tap Add to save your first to-do.
                        </p>
                    )}

                    {layout.done.length > 0 && (
                        <section className={styles.block} aria-label="Done">
                            <SectionHeader
                                className={styles.head}
                                title="Done"
                                meta={String(layout.done.length)}
                                actions={
                                    <Button variant="ghost" size="sm" onClick={() => clearDone(list)}>
                                        Clear
                                    </Button>
                                }
                            />
                            <ul className={styles.rows}>
                                <AnimatePresence initial={false}>
                                    {layout.done.map(rowOf)}
                                </AnimatePresence>
                            </ul>
                        </section>
                    )}
                </div>
            </DayLayout>
            <ListDialog request={naming} onSave={saveList} onClose={() => setNaming(null)} />
            <TodoPlanDialog request={planning} onClose={() => setPlanning(null)} />
        </Page>
    );
};

export default TodoPage;
