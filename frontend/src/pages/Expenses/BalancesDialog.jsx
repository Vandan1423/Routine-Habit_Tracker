import { useId, useState } from "react";
import FormFailure from "./FormFailure";
import { Button, Dialog, Input, Select } from "../../components/ui";
import { failureWords } from "../../lib/expenseWords";
import { currencySign, MOST_MONEY, readMoney, writeMoney } from "../../lib/money";
import styles from "./forms.module.css";

// Edit one account at a time so a partial save can never change another account.
const BalancesDialog = ({ open, accounts, selected, currency, onSave, onClose }) => {
    const formId = useId();
    const [seen, setSeen] = useState(false);
    const [id, setId] = useState("");
    const [name, setName] = useState("");
    const [amount, setAmount] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const choose = (account) => {
        setId(account?.id ?? "");
        setName(account?.name ?? "");
        setAmount(writeMoney(account?.balance ?? 0));
        setError("");
    };

    if (open !== seen) {
        setSeen(open);
        if (open) choose(selected ?? accounts[0]);
    }

    const account = accounts.find((item) => item.id === id);
    const submit = async (event) => {
        event.preventDefault();
        if (saving) return;
        const wanted = readMoney(amount);
        const label = name.trim();
        if (!label || label.toLowerCase() === "all accounts") return setError("Enter a different account name.");
        if (!Number.isFinite(wanted) || Math.abs(wanted) > MOST_MONEY) return setError("Enter a valid balance.");
        if (account && label === account.name && wanted === account.balance) return onClose();
        setSaving(true);
        setError("");
        try {
            const saved = await onSave(account, label, wanted);
            onClose(saved);
        } catch (failure) {
            setError(failureWords(failure));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => { if (!next && !saving) onClose(); }}
            size="sm"
            title={account ? "Manage accounts" : "Add bank account"}
            footer={
                <>
                    <Button disabled={saving} onClick={() => onClose()}>Cancel</Button>
                    <Button variant="primary" type="submit" form={formId} loading={saving}>
                        {account ? "Save" : "Add account"}
                    </Button>
                </>
            }
        >
            <form id={formId} className={styles.form} onSubmit={submit}>
                {account && (
                    <>
                        <Select
                            label="Account"
                            options={accounts.map((item) => ({ value: item.id, label: item.name }))}
                            value={id}
                            disabled={saving}
                            onChange={(key) => choose(accounts.find((item) => item.id === key))}
                        />
                        <Button size="sm" icon="plus" disabled={saving} onClick={() => choose(null)}>
                            Add bank account
                        </Button>
                    </>
                )}
                {account?.type !== "cash" && (
                    <Input
                        label="Bank account name"
                        placeholder="e.g. HDFC Savings"
                        autoComplete="off"
                        maxLength={60}
                        required
                        disabled={saving}
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                )}
                <Input
                    label={account ? "Current balance" : "Opening balance"}
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    disabled={saving}
                    leading={<span aria-hidden="true">{currencySign(currency)}</span>}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                />
                <p className={styles.note}>
                    {account ? "Adjusting the balance keeps all your transactions." : "Use a nickname. No bank details are needed."}
                </p>
                <FormFailure>{error}</FormFailure>
            </form>
        </Dialog>
    );
};

export default BalancesDialog;
