**English** | [Polski](dozzle.pl.md) · [All added widgets](README.md)

# Dozzle

![Dozzle](images/dozzle.webp)

Containers of all hosts that [Dozzle](https://dozzle.dev) sees: how many run, which have stopped or fail, which have a newer image, and which are the busiest. The tile only reads; it does not start, stop or update anything.

## In SPDpage

In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Dozzle**, enter the address and select **Authentication**. When Dozzle uses its own `simple` login, select **Login and password** and fill in both required fields. Select **No authentication** only for anonymous Dozzle access, then save. An existing saved password stays in place unless replaced or anonymous access is selected.

```yaml
- Tools:
    - Dozzle:
        widget:
          type: dozzle
          url: http://192.168.1.10:8080
          authMode: simple # simple or none
          username: name # required in simple mode
          password: password # required in simple mode
          list: all # optional: all, attention, none
```

| Field       | Meaning                       | By default |
| ----------- | ----------------------------- | ---------- |
| `running`   | running containers            | yes        |
| `stopped`   | stopped                       | yes        |
| `unhealthy` | unhealthy, restarting or dead | yes        |
| `updates`   | with a newer image            | yes        |
| `total`     | all containers                | no         |

`list: all` shows three lists, `attention` only the first two, `none` leaves just the numbers.

| List        | What it shows                                                                    |
| ----------- | -------------------------------------------------------------------------------- |
| Need a look | unhealthy, restarting, dead and stopped containers, with the host and since when |
| Available updates | containers with a newer image, with the versions                                 |
| Busiest now | containers that use the most processor, with memory                              |

**Good to know:** the number of updates comes from the check that Dozzle does itself; when it is switched off there, the number stays 0. Logins through another service (OIDC, a proxy) are not supported.

## In the original Homepage

Dozzle sends its list as a stream of events, which `customapi` cannot read, so this tile needs the code of SPDpage (see below). Containers that are unhealthy or stopped can be shown from [Portainer](portainer.md#in-the-original-homepage) instead, and the state of a single container by Homepage's own [Docker integration](https://gethomepage.dev/configs/docker/):

```yaml
- Tools:
    - Dozzle:
        icon: dozzle.png
        href: http://192.168.1.10:8080
        server: my-docker # the name from docker.yaml
        container: dozzle
        showStats: true
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage dozzle
```

The configuration is then the one from **In SPDpage**.
