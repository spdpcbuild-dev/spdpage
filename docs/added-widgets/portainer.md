**English** | [Polski](portainer.pl.md) · [All added widgets](README.md)

# Portainer

![Portainer](images/portainer.webp)

Every environment of this Portainer with running and all containers, stacks and the size of images; below, containers that are unhealthy, restarting or stopped, and stopped stacks.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/portainer/): the address and key stay the same, but the extended view totals all visible Docker environments.

## What it shows

| Part               | What it shows                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `running`, `stopped`, `total` across all Docker environments in extended view, or the configured `env` in basic view                                                                 |
| Environments       | up to ten: whether each answers, running and all containers, stacks, the size of images                                         |
| Need a look        | up to eight containers that are unhealthy, restarting, dead, paused or stopped, with the state Docker gives, and stopped stacks |

## In SPDpage

1. In Portainer open **My account > Access tokens**, add a token and copy it at once: it is shown only then. The tile sees the environments its owner sees.
2. Open the environment and read its number from the address: in `#!/2/docker/dashboard` it is `2`. The ID applies to the basic view; extended view totals all Docker environments visible to the token.
3. Set **Widget** to **Portainer** and enter the address, the number as `env` and the token.
4. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Tools:
    - Portainer:
        widget:
          type: portainer
          url: https://192.168.1.10:9443
          env: 2
          key: ptr_YOUR_TOKEN
          extended: true
```

**Good to know:** the free edition of Portainer does not tell which images have an update; the [Dozzle](dozzle.md) tile does. A certificate of its own, as on port 9443, is accepted.

## In the original Homepage

The numbers at the top of the tile come from the [Portainer widget](https://gethomepage.dev/widgets/services/portainer/) of Homepage: use the same configuration without `extended`. The lists below them can be made with the `customapi` widget; `2` is the number of the environment:

```yaml
- Tools:
    - Portainer:
        icon: portainer.png
        href: https://192.168.1.10:9443
        widgets:
          - type: portainer
            url: https://192.168.1.10:9443
            env: 2
            key: ptr_YOUR_TOKEN
          - type: customapi # environments and their running containers
            url: https://192.168.1.10:9443/api/endpoints
            headers:
              X-API-Key: ptr_YOUR_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Name
              label: Snapshots.0.RunningContainerCount
          - type: customapi # unhealthy containers
            url: https://192.168.1.10:9443/api/endpoints/2/docker/containers/json?all=1&filters=%7B%22health%22%3A%5B%22unhealthy%22%5D%7D
            headers:
              X-API-Key: ptr_YOUR_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Names.0
              label: Status
              limit: 8
          - type: customapi # stopped containers
            url: https://192.168.1.10:9443/api/endpoints/2/docker/containers/json?all=1&filters=%7B%22status%22%3A%5B%22exited%22%5D%7D
            headers:
              X-API-Key: ptr_YOUR_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Names.0
              label: Status
              limit: 8
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
