const database = {
  users: [
    {
      id: "1",
      name: "ali",
      email: "ali@gmail.com",
      password: "1232",
      account: "124847",
      wallet: {
        balance: 10000,
        currency: "MAD",
        cards: [
          {
            numcards: "124847",
            type: "visa",
            balance: 14712,
            expiry: "8/14/2027",
            vcc: "147",
          },
          {
            numcards: "124478",
            type: "mastercard",
            balance: 1470,
            expiry: "8/14/2028",
            vcc: "257",
          },
        ],
        transactions: [
          {
            id: "1",
            type: "credit",
            amount: 140,
            date: "8/14/2025",
            from: "Ahmed",
            to: "124847",
          },
          {
            id: "2",
            type: "debit",
            amount: 200,
            date: "8/13/2025",
            from: "124847",
            to: "Amazon",
          },
          {
            id: "3",
            type: "credit",
            amount: 250,
            date: "8/12/2025",
            from: "Ahmed",
            to: "124478",
          },
        ],
        beneficiaries: [
          { id: "1", name: "Ahmed", account: "12347" },
          { id: "2", name: "Meriem", account: "124478" },
        ],
      },
    },
    {
      id: "2",
      name: "youssef",
      email: "youssef@gmail.com",
      password: "12345",
      account: "12347",
      wallet: {
        balance: 2000,
        currency: "MAD",
        cards: [
          {
            numcards: "224847",
            type: "visa",
            balance: 14712,
            expiry: "8/14/2027",
            vcc: "147",
          },
          {
            numcards: "224478",
            type: "mastercard",
            balance: 1470,
            expiry: "8/14/2028",
            vcc: "257",
          },
        ],
        transactions: [
          {
            id: "1",
            type: "credit",
            amount: 140,
            date: "8/14/2025",
            from: "Ali",
            to: "12347",
          },
          {
            id: "2",
            type: "debit",
            amount: 200,
            date: "8/13/2025",
            from: "12347",
            to: "Amazon",
          },
          {
            id: "3",
            type: "credit",
            amount: 250,
            date: "8/12/2025",
            from: "Ali",
            to: "224478",
          },
        ],
        beneficiaries: [
          { id: "1", name: "Ali", account: "124847" },
          { id: "2", name: "Sara", account: "213456" },
        ],
      },
    },
  ],
};

export const finduserbymail = (mail, password) => {
  return database.users.find(
    (u) => u.email === mail && u.password === password
  );
};

export const getbeneficiaries = (id) => {
  return database.users.find((u) => u.id === id).wallet.beneficiaries;
};

export const findbeneficiarieByid = (id, beneficiaryId) => {
  return database.users
    .find((u) => u.id === id)
    .wallet.beneficiaries.find((u) => u.id === beneficiaryId);
};

export const finduserbyaccount = (numcompte) => {
  return database.users.find((u) => u.account === numcompte);
};

export const hasPaymentMethodDB = (userId) => {
  return database.users.find((u) => u.id === userId).wallet.cards.length > 0;
};

export const checkPaymentMethodDB = (numcard, userId) => {
  return (
    database.users
      .find((u) => u.id === userId)
      .wallet.cards.find((c) => c.numcards === numcard).expiry > new Date().toLocaleDateString()
  );
};
