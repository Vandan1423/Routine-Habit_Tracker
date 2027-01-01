import { Icon } from "../../components/ui";
import { formatMoney } from "../../lib/money";
import { formatMonth } from "../../lib/dates";
import styles from "./BalanceCard.module.css";

const BalanceCard = ({ model, onSelect, onManage }) => {
    const { selected, accounts, balance, currency, month, spent, income } = model;
    const amount = formatMoney(balance, currency);

    return (
        <section className={styles.card} aria-label="Account balance">
            <div className={styles.tools}>
                <label className={styles.picker}>
                    <span>{selected?.name ?? "All accounts"}</span>
                    <Icon name="chevron" />
                    <select
                        aria-label="Select account"
                        value={selected?.id ?? ""}
                        onChange={(event) => onSelect(event.target.value || undefined)}
                    >
                        <option value="">All accounts</option>
                        {accounts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                    </select>
                </label>
                <button type="button" className={styles.manage} onClick={onManage} aria-label="Manage accounts">
                    <Icon name="settings" /> Manage
                </button>
            </div>
            <div className={styles.balance} aria-live="polite">
                <span>Current balance</span>
                <strong style={{ "--digits": Math.max(9, amount.length) }}>{amount}</strong>
            </div>
            <dl className={styles.flow} aria-label={formatMonth(month)}>
                <div>
                    <dt><Icon name="arrow-right" /> Spent</dt>
                    <dd>{formatMoney(spent, currency)}</dd>
                </div>
                <div>
                    <dt><Icon name="arrow-right" /> Income</dt>
                    <dd>{formatMoney(income, currency)}</dd>
                </div>
            </dl>
        </section>
    );
};

export default BalanceCard;
