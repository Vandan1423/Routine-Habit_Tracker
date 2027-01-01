import { useNavigate } from "react-router-dom";
import { IconButton, Menu } from "../../components/ui";
import usePlan from "../../hooks/usePlan";
import useToday from "../../hooks/useToday";
import { itemPath } from "../Plan/planPaths";

// Keep the common actions visible. Reordering and time-of-day changes are in Manage.
const RowMenu = ({ item, onEdit, onSetAmount, onPause }) => {
    const navigate = useNavigate();
    const { routines, habits } = useToday();
    const { retireItem, deleteItem } = usePlan();
    const source = (item.kind === "habit" ? habits : routines).find((entry) => entry._id === item.id);

    return (
        <Menu
            align="end"
            trigger={<IconButton icon="more" size="sm" label={`Options for ${item.title}`} />}
        >
            {item.counted && (
                <>
                    <Menu.Item icon="plus" onSelect={() => onSetAmount(item)}>
                        Set amount…
                    </Menu.Item>
                    <Menu.Separator />
                </>
            )}
            <Menu.Item icon="edit" onSelect={() => onEdit(item)}>
                Edit
            </Menu.Item>
            {onPause && (
                <Menu.Item icon="pause" onSelect={() => onPause(item)}>
                    Pause…
                </Menu.Item>
            )}
            <Menu.Item icon="history" onSelect={() => navigate(itemPath(item))}>
                History
            </Menu.Item>
            <Menu.Separator />
            {source && onPause && (
                <Menu.Item icon="archive" onSelect={() => retireItem(item.kind, source)}>
                    Archive
                </Menu.Item>
            )}
            {source && (
                <Menu.Item icon="trash" tone="danger" onSelect={() => deleteItem(item.kind, source)}>
                    Move to Trash
                </Menu.Item>
            )}
        </Menu>
    );
};

export default RowMenu;
