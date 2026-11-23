package com.younube.tv;

import java.io.Serializable;

/** One entry of a card's long-press menu, as YouTube sends it: a label and the endpoint it runs. */
public class MenuItem implements Serializable {
    public final String label;
    public final String endpoint; // JSON of the command (serviceEndpoint or navigationEndpoint)

    public MenuItem(String label, String endpoint) {
        this.label = label;
        this.endpoint = endpoint;
    }
}
