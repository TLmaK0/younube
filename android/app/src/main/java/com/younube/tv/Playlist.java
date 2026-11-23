package com.younube.tv;

import java.io.Serializable;
import java.util.ArrayList;

/** A card that opens a page of its own: a playlist, Historial, Ver más tarde, Vídeos que me gustan… */
public class Playlist implements Serializable {
    public String browseId;
    public String params;
    public String title;
    public String thumb;
    public String detail;
    public ArrayList<MenuItem> menu = new ArrayList<>();
    public int[] gradient; // the shortcut tiles of Mi biblioteca: a coloured card with the title on it
}
