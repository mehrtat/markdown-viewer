# Order Service Guide

A short document that shows how Markdown Viewer renders an English file. It uses GitHub-style typography, so tables, task lists, `inline code` and syntax-highlighted blocks look familiar.

> Tip: switch themes and fonts from the toolbar in the corner. Your choice is remembered.

## Install

```bash
git clone https://example.com/orders.git
cd orders && npm install
npm start
```

## Configuration

```js
// Validate an order before it is stored.
export function validateOrder(order) {
  if (!order.items.length) {
    throw new Error('Order is empty');
  }
  const total = order.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return { ...order, total };
}
```

## Request flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as API
    participant W as Worker
    U->>A: POST /orders
    A->>W: queue job
    W-->>A: payment confirmed
    A-->>U: 201 Created
```

## Services

| Service | Port | Status |
| :-- | :-: | :-- |
| `api` | 8080 | running |
| `worker` | 9090 | running |
| `mailer` | 2525 | testing |

## Roadmap

- [x] Unit tests
- [x] Continuous delivery
- [ ] Reporting
- [ ] API reference
