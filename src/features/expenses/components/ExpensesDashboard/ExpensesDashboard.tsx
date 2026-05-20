import React, { useState, useMemo, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit,
  Calendar, 
  DollarSign,
  Receipt,
  CreditCard,
  Wallet,
  TrendingDown,
  PieChart
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useExpensesQuery, useDeleteExpenseMutation } from '../../services/useExpenses';
import { 
  SyncIndicator, 
  LoadingOverlay,
  Button 
} from '@/components/shared';
import { useStore } from '@/store/useStore';
import { formatPrice, formatDate } from '@/utils/formatters';
import styles from './ExpensesDashboard.module.css';

interface Expense {
  id: number;
  descripcion: string;
  categoria: string;
  monto: number;
  metodo_pago: string;
  fecha: string;
}

export const ExpensesDashboard = () => {
  const { t } = useTranslation();
  const openModal = useStore(state => state.openModal);
  const { data: expensesData, isLoading, isFetching } = useExpensesQuery();
  const deleteMutation = useDeleteExpenseMutation();
  
  const expenses = useMemo(() => {
    if (!expensesData) return [];
    return Array.isArray(expensesData) ? expensesData : [];
  }, [expensesData]);
  
  const [searchQuery, setSearchQuery] = useState('');

  const stats = useMemo(() => {
    const total = expenses.reduce((acc, curr) => acc + (curr.monto || 0), 0);
    return {
      total,
      count: expenses.length
    };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    if (!searchQuery.trim()) return expenses;
    const q = searchQuery.toLowerCase();
    return expenses.filter(e => 
      (e.descripcion && e.descripcion.toLowerCase().includes(q)) ||
      (e.categoria && e.categoria.toLowerCase().includes(q))
    );
  }, [expenses, searchQuery]);

  const handleDelete = useCallback(async (id: number) => {
    if (window.confirm(t('expenses.confirm_delete'))) {
      await deleteMutation.mutateAsync(id);
    }
  }, [t, deleteMutation]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const handleOpenModal = useCallback(() => {
    openModal('expenseForm');
  }, [openModal]);

  return (
    <div className={`${styles.container} ${styles.animateIn}`}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('expenses.title')}</h1>
          <p className={styles.subtitle}>{t('expenses.subtitle')}</p>
        </div>
        
        <div className={styles.headerActions}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder={t('expenses.search_placeholder')}
              className={styles.searchInput}
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
          
          <Button 
            variant="primary" 
            onClick={handleOpenModal}
            icon={Plus}
          >
            {t('expenses.add_btn')}
          </Button>
        </div>
      </header>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.statIconEmerald}`}>
            <TrendingDown size={24} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>{t('expenses.total_expenses')}</span>
            <div className={styles.statValue}>{formatPrice(stats.total)}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.statIconBlue}`}>
            <PieChart size={24} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>{t('expenses.count')}</span>
            <div className={styles.statValue}>{stats.count}</div>
          </div>
        </div>
      </div>

      <div className={styles.tableIsland}>
        <SyncIndicator isFetching={isFetching} hasData={expenses.length > 0} />
        
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('expenses.table.description')}</th>
                <th>{t('expenses.table.category')}</th>
                <th>{t('expenses.table.method')}</th>
                <th className={styles.thRight}>{t('expenses.table.amount')}</th>
                <th className={styles.thRight}>{t('expenses.table.date')}</th>
                <th className={styles.thCenter}>{t('common.action')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className={styles.loadingCell}>
                    <div className={styles.loadingState}>
                      <div className="ftui-spinner" />
                      <span>{t('common.loading')}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles.emptyCell}>
                    <div className={styles.emptyState}>
                      <DollarSign size={48} />
                      <p>{t('expenses.empty')}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense) => (
                  <tr key={expense.id} className={styles.row}>
                    <td className={styles.descriptionCell}>
                      <div className={styles.descriptionWrapper}>
                        <div className={styles.expenseIcon}>
                          <Receipt size={16} />
                        </div>
                        <span>{expense.descripcion}</span>
                      </div>
                    </td>
                    <td>
                      <span className={styles.categoryBadge}>
                        {t(`expenses.categories.${expense.categoria}`) || expense.categoria}
                      </span>
                    </td>
                    <td>
                      <div className={styles.methodInfo}>
                        {expense.metodo_pago === 'EFECTIVO' ? <Wallet size={14} /> : <CreditCard size={14} />}
                        <span>{t(`common.payment_methods.${expense.metodo_pago.toLowerCase()}`)}</span>
                      </div>
                    </td>
                    <td className={styles.amountCell}>{formatPrice(expense.monto)}</td>
                    <td className={styles.dateCell}>{formatDate(expense.fecha)}</td>
                    <td className={styles.actionsCell}>
                      <div className={styles.actions}>
                        <button className={styles.actionBtn} title={t('common.edit')}>
                          <Edit size={16} />
                        </button>
                        <button 
                          className={`${styles.actionBtn} ${styles.deleteBtn}`} 
                          title={t('common.delete')}
                          onClick={() => handleDelete(expense.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default ExpensesDashboard;
