import React from 'react'
import { useState, useEffect } from 'react'

type Account = {
    id: number
    username: string
    email: string
}
const AdminView = () => {
    const [accounts, setAccounts] = useState<Account[]>([])
    const [targetAccount, setTargetAccount] = useState('')
    useEffect(() => {
        async function loadAccounts() {
            try {
                const response = await fetch('http://127.0.0.1:8000/accounts')
                const json = await response.json()
                if (!response.ok) {
                    throw new Error(json.message)
                }
                setAccounts(json)
            } catch (error) {
                console.log(error.message)
            }
        }
    loadAccounts()
    }, [])

    async function updateAccountStatus(accountId) {
        try {
            const response = await fetch(`http://127.0.0.1:8000/accounts/${accountId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(accountId),
            });
            const json = await response.json()
            if (!response.ok) {
                throw new Error(json.message)
           }
           setAccounts((accounts) =>
                accounts.map((account) =>
                    account.id === accountId ? { ...account, suspended: json.suspended } : account)
                    )
           } catch (error) {
               console.log(error.message)
        }
    }

    return (
    <div>
        <h1>Registered Accounts</h1>
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Email Address</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                {accounts.filter((account) => account.role != 'admin').map((account) => (
                    <tr key={account.id}>
                        <td>{account.id}</td>
                        <td>{account.username}</td>
                        <td>{account.email}</td>
                        <td>{account.suspended ? 'Suspended' : 'Active'}</td>
                        <td>{account.suspended ? <button onClick={() => updateAccountStatus(account.id)}>Activate</button>
                         : <button onClick={() => updateAccountStatus(account.id)}>Suspend</button>}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
    )
}

export default AdminView