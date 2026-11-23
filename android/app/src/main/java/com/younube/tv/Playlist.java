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
}
