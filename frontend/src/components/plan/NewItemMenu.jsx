import { Button, Menu } from "../ui";

const NewItemMenu = ({ onNew }) => {
    const trigger = <Button variant="primary" icon="plus">Add</Button>;

    return (
        <Menu trigger={trigger} align="end">
            <Menu.Item icon="clock" onSelect={() => onNew({ kind: "routine" })}>
                Routine
            </Menu.Item>
            <Menu.Item icon="repeat" onSelect={() => onNew({ kind: "habit" })}>
                Habit
            </Menu.Item>
            <Menu.Separator />
            <Menu.Item icon="calendar" onSelect={() => onNew({ kind: "routine", once: true })}>
                One-off task
            </Menu.Item>
        </Menu>
    );
};

export default NewItemMenu;
